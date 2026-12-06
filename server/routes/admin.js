const express = require('express');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const { protect, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');

const router = express.Router();

// Role-based authorization demo: only users with role "admin" can call this.
router.get(
  '/stats',
  protect,
  authorize('admin'),
  asyncHandler(async (req, res) => {
    const [users, transactions] = await Promise.all([User.countDocuments(), Transaction.countDocuments()]);
    res.json({ users, transactions });
  })
);

module.exports = router;
