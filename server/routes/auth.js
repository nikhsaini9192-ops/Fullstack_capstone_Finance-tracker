const express = require('express');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const validate = require('../middleware/validate');
const asyncHandler = require('../middleware/asyncHandler');
const httpError = require('../utils/httpError');
const { protect } = require('../middleware/auth');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

const emailRule = body('email').trim().isEmail().withMessage('Enter a valid email address').toLowerCase();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
    emailRule,
    body('password').isLength({ min: 6, max: 100 }).withMessage('Password must be at least 6 characters'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) throw httpError(409, 'Email is already registered');
    const user = await User.create({ name, email, password }); // role is always "user"
    res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
  })
);

router.post(
  '/login',
  [emailRule, body('password').notEmpty().withMessage('Password is required')],
  validate,
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.body.email }).select('+password');
    if (!user || !(await user.matchPassword(req.body.password))) {
      throw httpError(401, 'Invalid email or password');
    }
    res.json({ token: signToken(user._id), user: publicUser(user) });
  })
);

router.get('/me', protect, (req, res) => res.json({ user: publicUser(req.user) }));

// JWTs are stateless: the client discards the token. Endpoint kept for a complete auth API.
router.post('/logout', protect, (req, res) => res.json({ message: 'Logged out' }));

module.exports = router;
