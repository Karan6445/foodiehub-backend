const Coupon = require('../models/Coupon');

function computeItemUnitPrice(food, selectedSize, selectedAddons = []) {
  const sizeExtras =
    food.sizeExtraPrices instanceof Map
      ? Object.fromEntries(food.sizeExtraPrices.entries())
      : food.sizeExtraPrices || {};
  const sizeExtra = Number(sizeExtras[selectedSize] || 0);
  const addonsTotal = selectedAddons.reduce(
    (sum, addon) => sum + Number(addon.price || 0),
    0
  );
  return Number(food.price || 0) + sizeExtra + addonsTotal;
}

function roundCurrency(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

async function calculatePricing(items, rawCouponCode = null) {
  const subtotal = roundCurrency(
    items.reduce((sum, item) => {
      const unit = computeItemUnitPrice(
        item.food,
        item.selectedSize,
        item.selectedAddons
      );
      return sum + unit * item.quantity;
    }, 0)
  );

  if (items.length === 0 || subtotal === 0) {
    return {
      subtotal: 0,
      deliveryFee: 0,
      taxes: 0,
      discount: 0,
      totalAmount: 0,
      appliedCoupon: null,
      couponError: null,
    };
  }

  let appliedCoupon = null;
  let couponError = null;
  let discount = 0;
  let freeDeliveryByCoupon = false;

  if (rawCouponCode && rawCouponCode.trim()) {
    const code = rawCouponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon) {
      couponError = 'Invalid or expired coupon code.';
    } else if (subtotal < coupon.minOrderAmount) {
      const diff = Math.ceil(coupon.minOrderAmount - subtotal);
      couponError = `Add items worth \u20B9${diff} more to use ${code}.`;
    } else {
      appliedCoupon = coupon.code;
      if (coupon.type === 'percent') {
        const raw = (subtotal * coupon.value) / 100;
        discount = coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw;
      } else if (coupon.type === 'flat') {
        discount = coupon.value;
      } else if (coupon.type === 'free_delivery') {
        freeDeliveryByCoupon = true;
      }
      discount = roundCurrency(discount);
    }
  }

  const deliveryFee =
    freeDeliveryByCoupon || subtotal >= 499 ? 0 : 35;
  const taxes = roundCurrency(subtotal * 0.05);
  const totalAmount = roundCurrency(
    Math.max(0, subtotal + deliveryFee + taxes - discount)
  );

  return {
    subtotal,
    deliveryFee,
    taxes,
    discount,
    totalAmount,
    appliedCoupon,
    couponError,
  };
}

module.exports = { computeItemUnitPrice, calculatePricing, roundCurrency };
