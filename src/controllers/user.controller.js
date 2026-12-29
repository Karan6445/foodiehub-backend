const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');

const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, phone, avatarUrl, notificationsEnabled } = req.body;

  if (email && email !== req.user.email) {
    const taken = await User.findOne({ email, _id: { $ne: req.user._id } });
    if (taken) {
      throw new ApiError(409, 'This email address is already in use.', [
        { field: 'email', message: 'Email is already registered' },
      ]);
    }
    req.user.email = email;
  }

  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (avatarUrl !== undefined) req.user.avatarUrl = avatarUrl;
  if (notificationsEnabled !== undefined) {
    req.user.notificationsEnabled = notificationsEnabled;
  }

  await req.user.save();
  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: req.user.toSafeJSON(),
  });
});

const addAddress = asyncHandler(async (req, res) => {
  const address = {
    id: `addr_${Date.now()}`,
    ...req.body,
  };
  req.user.addresses.push(address);
  req.user.selectedAddressId = address.id;
  await req.user.save();

  res.status(201).json({
    success: true,
    message: 'Address added successfully',
    address,
    user: req.user.toSafeJSON(),
  });
});

const selectAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.body;
  const exists = req.user.addresses.some((a) => a.id === addressId);
  if (!exists) {
    throw new ApiError(404, 'Address not found.');
  }
  req.user.selectedAddressId = addressId;
  await req.user.save();

  res.json({
    success: true,
    message: 'Delivery address selected',
    user: req.user.toSafeJSON(),
  });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  if (req.user.addresses.length <= 1) {
    throw new ApiError(400, 'At least one saved address is required.');
  }
  const before = req.user.addresses.length;
  req.user.addresses = req.user.addresses.filter((a) => a.id !== addressId);
  if (req.user.addresses.length === before) {
    throw new ApiError(404, 'Address not found.');
  }
  if (req.user.selectedAddressId === addressId) {
    req.user.selectedAddressId = req.user.addresses[0].id;
  }
  await req.user.save();

  res.json({
    success: true,
    message: 'Address removed',
    user: req.user.toSafeJSON(),
  });
});

module.exports = { updateProfile, addAddress, selectAddress, deleteAddress };
