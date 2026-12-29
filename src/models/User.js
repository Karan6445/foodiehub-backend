const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: {
      type: String,
      enum: ['Home', 'Work', 'Other'],
      default: 'Home',
    },
    fullAddress: { type: String, required: true, trim: true },
    landmark: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    avatarUrl: {
      type: String,
      default:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    },
    notificationsEnabled: { type: Boolean, default: true },
    selectedAddressId: { type: String, default: 'addr_1' },
    addresses: { type: [addressSchema], default: [] },
    wishlistFoodIds: { type: [String], default: [] },
    favoriteRestaurantIds: { type: [String], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: String(this._id),
    name: this.name,
    email: this.email,
    phone: this.phone,
    avatarUrl: this.avatarUrl,
    notificationsEnabled: this.notificationsEnabled,
    selectedAddressId: this.selectedAddressId,
    addresses: this.addresses,
    wishlistFoodIds: this.wishlistFoodIds,
    favoriteRestaurantIds: this.favoriteRestaurantIds,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
