const jwt      = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User     = require('../models/User');
const AppError = require('../utils/AppError');

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Signs a JWT containing the user's _id.
 * Expiry defaults to 7d if JWT_EXPIRE is not set in .env.
 */
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

/**
 * Builds the safe user payload (no password) and attaches the token,
 * then sends the response.
 */
const sendToken = (user, statusCode, res) => {
  const token = generateToken(user._id);
  res.status(statusCode).json({
    success: true,
    token,
    user: {
      _id:       user._id,
      name:      user.name,
      email:     user.email,
      role:      user.role,
      avatar:    user.avatar,
      createdAt: user.createdAt,
    },
  });
};

// ── @route   POST /api/auth/register ──────────────────────────────────────────
// @access  Public
const register = async (req, res, next) => {
  // 1. Validate input fields via express-validator
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { name, email, password } = req.body;

    // 2. Prevent duplicate emails
    const exists = await User.findOne({ email });
    if (exists) return next(new AppError('Email already in use', 400));

    // 3. Role is always 'member' on self-registration — admins are assigned
    //    via the admin panel (PUT /api/users/:id) to prevent privilege escalation.
    const user = await User.create({ name, email, password, role: 'member' });

    // 4. Return JWT + safe user object
    sendToken(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// ── @route   POST /api/auth/login ─────────────────────────────────────────────
// @access  Public
const login = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ success: false, errors: errors.array() });

  try {
    const { email, password } = req.body;

    // 1. Find user — must explicitly select password (field has select:false)
    const user = await User.findOne({ email }).select('+password');

    // 2. Use constant-time bcrypt compare via the model method
    if (!user || !(await user.matchPassword(password)))
      return next(new AppError('Invalid email or password', 401));

    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// ── @route   GET /api/auth/me ─────────────────────────────────────────────────
// @access  Private (protect middleware attaches req.user)
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// ── @route   PUT /api/auth/change-password ────────────────────────────────────
// @access  Private
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword)
      return next(new AppError('Provide currentPassword and newPassword', 400));

    if (newPassword.length < 6)
      return next(new AppError('New password must be at least 6 characters', 400));

    // Fetch the user including the hashed password
    const user = await User.findById(req.user._id).select('+password');

    // Verify current password before allowing the change
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) return next(new AppError('Current password is incorrect', 401));

    // The pre-save hook will hash newPassword automatically
    user.password = newPassword;
    await user.save();

    // Issue a fresh token so the client doesn't need to re-login
    sendToken(user, 200, res);
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, getMe, changePassword };
