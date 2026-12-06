const express = require('express');
const { body, param } = require('express-validator');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { EXPENSE_CATEGORIES } = require('../constants');
const { MONTH_RE, resolveMonth, monthRange } = require('../utils/dates');

const router = express.Router();
router.use(protect);

const round = (n) => Math.round(n * 100) / 100;

// READ: budgets for a month, each with how much has been spent so far
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const month = resolveMonth(req.query.month);
    const { start, end } = monthRange(month);
    const [budgets, spentRows] = await Promise.all([
      Budget.find({ user: req.user._id, month }).sort({ category: 1 }),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
      ]),
    ]);
    const byCategory = Object.fromEntries(spentRows.map((r) => [r._id, r.total]));
    const overall = spentRows.reduce((s, r) => s + r.total, 0);
    res.json({
      month,
      budgets: budgets.map((b) => {
        const spent = round(b.category === 'Overall' ? overall : byCategory[b.category] || 0);
        return { _id: b._id, month: b.month, category: b.category, limit: b.limit, spent, percent: Math.round((spent / b.limit) * 100) };
      }),
    });
  })
);

const rules = [
  body('month').matches(MONTH_RE).withMessage('Month must be in YYYY-MM format'),
  body('category')
    .isIn(['Overall', ...EXPENSE_CATEGORIES])
    .withMessage('Choose a valid expense category or Overall'),
  body('limit').isFloat({ min: 1, max: 1e9 }).withMessage('Limit must be at least 1').toFloat(),
];

// CREATE or UPDATE (one budget per category per month)
router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const { month, category, limit } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, month, category },
      { limit },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(budget);
  })
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid budget id')],
  validate,
  asyncHandler(async (req, res) => {
    const b = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!b) throw httpError(404, 'Budget not found');
    res.json({ message: 'Budget deleted' });
  })
);

module.exports = router;
