const express = require('express');
const { body, param } = require('express-validator');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { validCategory } = require('../constants');

const router = express.Router();
router.use(protect);

const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0, max: 1e9 }).withMessage('Amount must be greater than 0').toFloat(),
  body('category').custom((value, { req }) => {
    if (!validCategory(req.body.type, value)) throw new Error('Invalid category for this transaction type');
    return true;
  }),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 200 }).withMessage('Description max 200 characters'),
  body('date').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid date').toDate(),
];
const idRule = param('id').isMongoId().withMessage('Invalid transaction id');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const validDate = (v) => v && !Number.isNaN(new Date(v).getTime());

function buildFilter(q, userId) {
  const f = { user: userId };
  if (['income', 'expense'].includes(q.type)) f.type = q.type;
  if (q.category) f.category = String(q.category);
  if (q.search) {
    const rx = new RegExp(escapeRegex(String(q.search).slice(0, 50)), 'i');
    f.$or = [{ description: rx }, { category: rx }];
  }
  const date = {};
  if (validDate(q.from)) date.$gte = new Date(q.from);
  if (validDate(q.to)) {
    const t = new Date(q.to);
    t.setUTCDate(t.getUTCDate() + 1); // include the whole "to" day
    date.$lt = t;
  }
  if (Object.keys(date).length) f.date = date;
  return f;
}

// READ (list with filters + pagination)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const filter = buildFilter(req.query, req.user._id);
    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(filter),
    ]);
    res.json({ transactions, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
  })
);

// EXTRA FEATURE: CSV export (defined before any "/:id" route)
const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = `'${s}`; // block spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const rows = await Transaction.find(buildFilter(req.query, req.user._id)).sort({ date: -1 }).limit(10000);
    const lines = ['Date,Type,Category,Description,Amount'];
    rows.forEach((t) =>
      lines.push([t.date.toISOString().slice(0, 10), t.type, t.category, t.description, t.amount].map(csvCell).join(','))
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="transactions.csv"');
    res.send(lines.join('\n'));
  })
);

// CREATE
router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const { type, amount, category, description, date } = req.body;
    const tx = await Transaction.create({ user: req.user._id, type, amount, category, description, date });
    res.status(201).json(tx);
  })
);

// UPDATE
router.put(
  '/:id',
  [idRule, ...rules],
  validate,
  asyncHandler(async (req, res) => {
    const { type, amount, category, description, date } = req.body;
    const update = { type, amount, category, description: description || '' };
    if (date) update.date = date;
    const tx = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, update, {
      new: true,
      runValidators: true,
    });
    if (!tx) throw httpError(404, 'Transaction not found');
    res.json(tx);
  })
);

// DELETE
router.delete(
  '/:id',
  [idRule],
  validate,
  asyncHandler(async (req, res) => {
    const tx = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!tx) throw httpError(404, 'Transaction not found');
    res.json({ message: 'Transaction deleted' });
  })
);

module.exports = router;
