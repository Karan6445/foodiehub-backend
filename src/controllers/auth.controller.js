const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', [
      { field: 'email', message: 'Email is already registered' },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const defaultAddressId = 'addr_1';
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    selectedAddressId: defaultAddressId,
    addresses: [
      {
        id: defaultAddressId,
        label: 'Home',
        fullAddress: '14 Palm Grove Apt, 100ft Road',
        landmark: 'Metro Station',
        city: 'Bengaluru',
        pincode: '560038',
      },
    ],
  });

  const token = signToken(user._id);
  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: user.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);
  res.json({
    success: true,
    message: 'Signed in successfully',
    token,
    user: user.toSafeJSON(),
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    // Return uniform response for security
    return res.json({
      success: true,
      message: 'If that email exists, a password reset code has been generated.',
    });
  }

  await PasswordResetToken.deleteMany({ userId: user._id });
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  await PasswordResetToken.create({
    userId: user._id,
    token,
    expiresAt: new Date(Date.now() + 15 * 60 * 1000),
  });

  return res.json({
    success: true,
    message: 'Password reset code generated (valid for 15 minutes).',
    ...(env.nodeEnv !== 'production' ? { demoResetCode: token } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const record = await PasswordResetToken.findOne({
    token: token.toUpperCase(),
    used: false,
    expiresAt: { $gt: new Date() },
  });

  if (!record) {
    throw new ApiError(400, 'Invalid or expired reset code.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await User.findByIdAndUpdate(record.userId, { passwordHash });
  record.used = true;
  await record.save();

  res.json({
    success: true,
    message: 'Password updated successfully. Please sign in.',
  });
});

module.exports = { register, login, me, forgotPassword, resetPassword };
