const express = require('express');
const { body, param } = require('express-validator');
const Goal = require('../models/Goal');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');

const router = express.Router();
router.use(protect);

const idRule = param('id').isMongoId().withMessage('Invalid goal id');
const rules = [
  body('title').trim().isLength({ min: 1, max: 100 }).withMessage('Title is required (max 100 characters)'),
  body('targetAmount').isFloat({ min: 1, max: 1e10 }).withMessage('Target must be at least 1').toFloat(),
  body('deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Invalid deadline').toDate(),
];

router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await Goal.find({ user: req.user._id }).sort({ createdAt: -1 }));
  })
);

router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const { title, targetAmount, deadline } = req.body;
    res.status(201).json(await Goal.create({ user: req.user._id, title, targetAmount, deadline }));
  })
);

router.put(
  '/:id',
  [idRule, ...rules],
  validate,
  asyncHandler(async (req, res) => {
    const { title, targetAmount, deadline } = req.body;
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title, targetAmount, deadline: deadline || null },
      { new: true, runValidators: true }
    );
    if (!goal) throw httpError(404, 'Goal not found');
    res.json(goal);
  })
);

// Add money towards a goal
router.post(
  '/:id/contribute',
  [idRule, body('amount').isFloat({ gt: 0, max: 1e9 }).withMessage('Amount must be greater than 0').toFloat()],
  validate,
  asyncHandler(async (req, res) => {
    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $inc: { savedAmount: req.body.amount } },
      { new: true }
    );
    if (!goal) throw httpError(404, 'Goal not found');
    res.json(goal);
  })
);

router.delete(
  '/:id',
  [idRule],
  validate,
  asyncHandler(async (req, res) => {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) throw httpError(404, 'Goal not found');
    res.json({ message: 'Goal deleted' });
  })
);

module.exports = router;
