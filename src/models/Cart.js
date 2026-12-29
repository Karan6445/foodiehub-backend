const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema(
  {
    cartKey: { type: String, required: true },
    foodId: { type: String, required: true },
    food: { type: mongoose.Schema.Types.Mixed, required: true },
    quantity: { type: Number, required: true, min: 1, max: 30 },
    selectedSize: { type: String, default: 'Regular' },
    selectedAddons: { type: [mongoose.Schema.Types.Mixed], default: [] },
    specialInstructions: { type: String, default: '', maxlength: 300 },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: { type: [cartItemSchema], default: [] },
    appliedCoupon: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', cartSchema);
