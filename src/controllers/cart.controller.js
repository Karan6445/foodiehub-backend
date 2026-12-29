const Cart = require('../models/Cart');
const Food = require('../models/Food');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { calculatePricing } = require('../utils/priceCalculator');

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ userId });
  if (!cart) {
    cart = await Cart.create({ userId, items: [], appliedCoupon: null });
  }
  return cart;
}

async function serializeCart(cart) {
  const pricing = await calculatePricing(cart.items, cart.appliedCoupon);
  if (cart.appliedCoupon && pricing.couponError) {
    cart.appliedCoupon = null;
    await cart.save();
  }
  return {
    items: cart.items.map((item) => ({
      cartKey: item.cartKey,
      food: item.food,
      quantity: item.quantity,
      selectedSize: item.selectedSize,
      selectedAddons: item.selectedAddons,
      specialInstructions: item.specialInstructions,
    })),
    appliedCoupon: pricing.appliedCoupon,
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    taxes: pricing.taxes,
    discount: pricing.discount,
    totalAmount: pricing.totalAmount,
  };
}

function buildCartKey(foodId, size, addonIds, instructions) {
  const sorted = [...addonIds].sort();
  return `${foodId}|${size}|${sorted.join(',')}|${instructions.trim()}`;
}

const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.json({ success: true, data: await serializeCart(cart) });
});

const addToCart = asyncHandler(async (req, res) => {
  const { foodId, quantity, selectedSize, selectedAddonIds, specialInstructions } =
    req.body;

  const foodDoc = await Food.findOne({ id: foodId });
  if (!foodDoc) {
    throw new ApiError(404, 'Food item not found.');
  }

  const food = foodDoc.toClientJSON();
  const size = food.sizes.includes(selectedSize) ? selectedSize : food.sizes[0];
  const selectedAddons = food.addons.filter((a) =>
    selectedAddonIds.includes(a.id)
  );
  const cartKey = buildCartKey(
    food.id,
    size,
    selectedAddons.map((a) => a.id),
    specialInstructions
  );

  const cart = await getOrCreateCart(req.user._id);
  const idx = cart.items.findIndex((i) => i.cartKey === cartKey);
  if (idx >= 0) {
    cart.items[idx].quantity = Math.min(30, cart.items[idx].quantity + quantity);
  } else {
    cart.items.push({
      cartKey,
      foodId: food.id,
      food,
      quantity,
      selectedSize: size,
      selectedAddons,
      specialInstructions,
    });
  }

  await cart.save();
  res.status(201).json({
    success: true,
    message: `${food.name} added to cart`,
    data: await serializeCart(cart),
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { cartKey } = req.params;
  const decodedKey = decodeURIComponent(cartKey);
  const { quantity } = req.body;

  const cart = await getOrCreateCart(req.user._id);
  const idx = cart.items.findIndex((i) => i.cartKey === decodedKey);
  if (idx < 0) {
    throw new ApiError(404, 'Cart item not found.');
  }

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
  } else {
    cart.items[idx].quantity = quantity;
  }

  if (cart.items.length === 0) cart.appliedCoupon = null;
  await cart.save();

  res.json({ success: true, data: await serializeCart(cart) });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const decodedKey = decodeURIComponent(req.params.cartKey);
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => i.cartKey !== decodedKey);
  if (cart.items.length === 0) cart.appliedCoupon = null;
  await cart.save();

  res.json({ success: true, data: await serializeCart(cart) });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  cart.appliedCoupon = null;
  await cart.save();

  res.json({ success: true, message: 'Cart cleared', data: await serializeCart(cart) });
});

const applyCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  if (cart.items.length === 0) {
    throw new ApiError(400, 'Add items to your cart before applying a coupon.');
  }

  const code = req.body.code.trim().toUpperCase();
  const pricing = await calculatePricing(cart.items, code);
  if (pricing.couponError) {
    throw new ApiError(400, pricing.couponError);
  }

  cart.appliedCoupon = pricing.appliedCoupon;
  await cart.save();

  res.json({
    success: true,
    message: `Coupon ${pricing.appliedCoupon} applied!`,
    data: await serializeCart(cart),
  });
});

const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.appliedCoupon = null;
  await cart.save();

  res.json({ success: true, data: await serializeCart(cart) });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  applyCoupon,
  removeCoupon,
};
