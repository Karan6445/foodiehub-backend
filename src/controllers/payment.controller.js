const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { calculatePricing } = require('../utils/priceCalculator');

function getRazorpayClient() {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    throw new ApiError(
      500,
      'Razorpay keys are not configured on the server (.env).'
    );
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

const createRazorpayOrder = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty. Add items before paying.');
  }

  const requestedCoupon = req.body.couponCode ?? cart.appliedCoupon;
  const pricing = await calculatePricing(cart.items, requestedCoupon);
  if (requestedCoupon && pricing.couponError) {
    throw new ApiError(400, pricing.couponError);
  }

  const amountPaise = Math.round(pricing.totalAmount * 100);
  if (amountPaise < 100) {
    throw new ApiError(400, 'Order amount must be at least \u20B91 to pay online.');
  }

  const receipt = `fh_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
  const razorpay = getRazorpayClient();

  let rzpOrder;
  try {
    rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: {
        userId: String(req.user._id),
        userEmail: req.user.email,
        couponCode: pricing.appliedCoupon || '',
      },
    });
  } catch (err) {
    const desc =
      err?.error?.description ||
      err?.message ||
      'Unable to create Razorpay order.';
    throw new ApiError(502, `Razorpay error: ${desc}`);
  }

  res.status(201).json({
    success: true,
    keyId: env.razorpayKeyId,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    receipt: rzpOrder.receipt,
    pricing: {
      subtotal: pricing.subtotal,
      deliveryFee: pricing.deliveryFee,
      taxes: pricing.taxes,
      discount: pricing.discount,
      totalAmount: pricing.totalAmount,
      appliedCoupon: pricing.appliedCoupon,
    },
  });
});

const verifyRazorpayPayment = asyncHandler(async (req, res) => {
  const {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    deliveryAddress,
    deliveryInstructions,
    couponCode,
  } = req.body;

  if (!env.razorpayKeySecret) {
    throw new ApiError(500, 'Razorpay secret is missing on the server.');
  }

  // Prevent duplicate order creation on retried verification calls
  const existingOrder = await Order.findOne({
    userId: req.user._id,
    razorpayPaymentId,
  });
  if (existingOrder) {
    return res.json({
      success: true,
      message: 'Payment already verified and order placed!',
      data: existingOrder.toClientJSON(),
    });
  }

  const expectedHex = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(razorpaySignature, 'hex');
  const isValid =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isValid) {
    throw new ApiError(
      400,
      'Payment signature verification failed. Please contact support if money was deducted.'
    );
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(
      400,
      'Cart is empty. Payment was verified but no active cart items were found.'
    );
  }

  const pricing = await calculatePricing(
    cart.items,
    couponCode ?? cart.appliedCoupon
  );
  const firstFood = cart.items[0].food;
  const restaurant = await Restaurant.findOne({
    id: firstFood.restaurantId,
  }).lean();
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
    paymentMethod: 'Razorpay (Test Mode)',
    paymentStatus: 'paid',
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    deliveryAddress,
    deliveryInstructions,
    couponCode: pricing.appliedCoupon,
    placedAt: new Date(),
    estimatedMinutes: restaurant?.deliveryMinutes || 30,
    status: 'placed',
  });

  cart.items = [];
  cart.appliedCoupon = null;
  await cart.save();

  return res.status(201).json({
    success: true,
    message: 'Payment successful! Your order has been placed.',
    data: order.toClientJSON(),
  });
});

const testCompleteRazorpayPayment = asyncHandler(async (req, res) => {
  if (
    env.nodeEnv === 'production' ||
    !env.razorpayKeyId.startsWith('rzp_test_')
  ) {
    throw new ApiError(
      403,
      'Test payment simulation is only available with Razorpay Test Mode keys.'
    );
  }

  const {
    razorpayOrderId,
    deliveryAddress,
    deliveryInstructions,
    couponCode,
    methodLabel,
  } = req.body;

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty. Add items before paying.');
  }

  const razorpayPaymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
  const razorpaySignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const pricing = await calculatePricing(
    cart.items,
    couponCode ?? cart.appliedCoupon
  );
  const firstFood = cart.items[0].food;
  const restaurant = await Restaurant.findOne({
    id: firstFood.restaurantId,
  }).lean();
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
    paymentMethod: methodLabel || 'Razorpay (Test Mode)',
    paymentStatus: 'paid',
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    deliveryAddress,
    deliveryInstructions,
    couponCode: pricing.appliedCoupon,
    placedAt: new Date(),
    estimatedMinutes: restaurant?.deliveryMinutes || 30,
    status: 'placed',
  });

  cart.items = [];
  cart.appliedCoupon = null;
  await cart.save();

  return res.status(201).json({
    success: true,
    message: 'Payment successful! Your order has been placed.',
    data: order.toClientJSON(),
  });
});

module.exports = {
  createRazorpayOrder,
  verifyRazorpayPayment,
  testCompleteRazorpayPayment,
};
