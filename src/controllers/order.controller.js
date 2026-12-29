const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { calculatePricing } = require('../utils/priceCalculator');

const NEXT_STAGE = {
  placed: { status: 'accepted', eta: 26 },
  accepted: { status: 'preparing', eta: 18 },
  preparing: { status: 'outForDelivery', eta: 9 },
  outForDelivery: { status: 'delivered', eta: 0 },
};

const getOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ placedAt: -1 });
  res.json({
    success: true,
    count: orders.length,
    data: orders.map((o) => o.toClientJSON()),
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  res.json({ success: true, data: order.toClientJSON() });
});

const placeOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty. Add items before placing an order.');
  }

  const { paymentMethod, deliveryAddress, deliveryInstructions, couponCode } =
    req.body;
  const pricing = await calculatePricing(
    cart.items,
    couponCode || cart.appliedCoupon
  );

  if ((couponCode || cart.appliedCoupon) && pricing.couponError) {
    throw new ApiError(400, pricing.couponError);
  }

  const firstFood = cart.items[0].food;
  const restaurant = await Restaurant.findOne({ id: firstFood.restaurantId }).lean();
  const rand = 1000 + Math.floor(Math.random() * 8999);
  const year = new Date().getFullYear();

  const order = await Order.create({
    userId: req.user._id,
    orderNumber: `FH-${year}-${rand}`,
    restaurantId: firstFood.restaurantId,
    restaurantName: restaurant?.name || firstFood.restaurantName,
    restaurantImageUrl: restaurant?.coverImageUrl || firstFood.imageUrl,
    restaurantAddress: restaurant?.address || 'Central Kitchen District',
    items: cart.items.map((item) => ({
      cartKey: item.cartKey,
      food: item.food,
      quantity: item.quantity,
      selectedSize: item.selectedSize,
      selectedAddons: item.selectedAddons,
      specialInstructions: item.specialInstructions,
    })),
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    taxes: pricing.taxes,
    discount: pricing.discount,
    totalAmount: pricing.totalAmount,
    paymentMethod,
    paymentStatus: paymentMethod === 'Cash on Delivery' ? 'cod' : 'pending',
    deliveryAddress,
    deliveryInstructions,
    couponCode: pricing.appliedCoupon,
    placedAt: new Date(),
    estimatedMinutes: restaurant?.deliveryMinutes || 30,
    status: 'placed',
  });

  // Clear server cart atomically after successful order creation
  cart.items = [];
  cart.appliedCoupon = null;
  await cart.save();

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: order.toClientJSON(),
  });
});

const advanceOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const next = NEXT_STAGE[order.status];
  if (!next) {
    throw new ApiError(400, `Cannot advance an order that is ${order.status}.`);
  }

  order.status = next.status;
  order.estimatedMinutes = next.eta;
  await order.save();

  res.json({ success: true, data: order.toClientJSON() });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (!['placed', 'accepted'].includes(order.status)) {
    throw new ApiError(
      400,
      'Orders can only be cancelled before food preparation begins.'
    );
  }

  order.status = 'cancelled';
  order.estimatedMinutes = 0;
  await order.save();

  res.json({
    success: true,
    message: 'Order cancelled successfully',
    data: order.toClientJSON(),
  });
});

module.exports = {
  getOrders,
  getOrderById,
  placeOrder,
  advanceOrderStatus,
  cancelOrder,
};
