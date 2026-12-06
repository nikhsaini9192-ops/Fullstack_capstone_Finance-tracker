const express = require('express');
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const { resolveMonth, monthRange } = require('../utils/dates');

const router = express.Router();
router.use(protect);

const round = (n) => Math.round((n || 0) * 100) / 100;

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const month = resolveMonth(req.query.month);
    const { start, end } = monthRange(month);
    const [y, m] = month.split('-').map(Number);
    const trendStart = new Date(Date.UTC(y, m - 6, 1)); // 6 months ending at the selected month
    const uid = req.user._id;

    const [totals, categories, trendRows, recent] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: uid, date: { $gte: start, $lt: end } } },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: uid, date: { $gte: trendStart, $lt: end } } },
        { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } },
      ]),
      Transaction.find({ user: uid }).sort({ date: -1, createdAt: -1 }).limit(5),
    ]);

    const get = (type) => totals.find((t) => t._id === type) || { total: 0, count: 0 };
    const income = round(get('income').total);
    const expense = round(get('expense').total);

    const trend = [];
    for (let i = 5; i >= 0; i -= 1) {
      const key = new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7);
      const pick = (t) => trendRows.find((r) => r._id.m === key && r._id.t === t)?.total || 0;
      trend.push({ month: key, income: round(pick('income')), expense: round(pick('expense')) });
    }

    res.json({
      month,
      income,
      expense,
      balance: round(income - expense),
      count: get('income').count + get('expense').count,
      categories: categories.map((c) => ({ category: c._id, total: round(c.total) })),
      trend,
      recent,
    });
  })
);

module.exports = router;
