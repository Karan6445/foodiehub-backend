const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    cartKey: { type: String, required: true },
    food: { type: mongoose.Schema.Types.Mixed, required: true },
    quantity: { type: Number, required: true, min: 1 },
    selectedSize: { type: String, default: 'Regular' },
    selectedAddons: { type: [mongoose.Schema.Types.Mixed], default: [] },
    specialInstructions: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orderNumber: { type: String, required: true, unique: true, index: true },
    restaurantId: { type: String, required: true },
    restaurantName: { type: String, required: true },
    restaurantImageUrl: { type: String, required: true },
    restaurantAddress: { type: String, required: true },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    taxes: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    paymentStatus: {
      type: String,
      enum: ['cod', 'pending', 'paid', 'failed'],
      default: 'cod',
    },
    razorpayOrderId: { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null, select: false },
    deliveryAddress: { type: String, required: true },
    deliveryInstructions: { type: String, default: '' },
    couponCode: { type: String, default: null },
    placedAt: { type: Date, default: Date.now },
    estimatedMinutes: { type: Number, default: 30 },
    status: {
      type: String,
      enum: ['placed', 'accepted', 'preparing', 'outForDelivery', 'delivered', 'cancelled'],
      default: 'placed',
      index: true,
    },
  },
  { timestamps: true }
);

orderSchema.methods.toClientJSON = function toClientJSON() {
  return {
    id: String(this._id),
    orderNumber: this.orderNumber,
    restaurantId: this.restaurantId,
    restaurantName: this.restaurantName,
    restaurantImageUrl: this.restaurantImageUrl,
    restaurantAddress: this.restaurantAddress,
    items: this.items,
    subtotal: this.subtotal,
    deliveryFee: this.deliveryFee,
    taxes: this.taxes,
    discount: this.discount,
    totalAmount: this.totalAmount,
    paymentMethod: this.paymentMethod,
    paymentStatus: this.paymentStatus || 'cod',
    razorpayOrderId: this.razorpayOrderId || null,
    razorpayPaymentId: this.razorpayPaymentId || null,
    deliveryAddress: this.deliveryAddress,
    deliveryInstructions: this.deliveryInstructions,
    couponCode: this.couponCode,
    placedAt: this.placedAt.toISOString(),
    estimatedMinutes: this.estimatedMinutes,
    status: this.status,
  };
};

module.exports = mongoose.model('Order', orderSchema);
