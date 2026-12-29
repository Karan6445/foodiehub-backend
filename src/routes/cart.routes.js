const express = require('express');
const cartController = require('../controllers/cart.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  addToCartSchema,
  updateCartItemSchema,
  applyCouponSchema,
} = require('../validators/cart.validator');

const router = express.Router();

router.use(protect);
router.get('/', cartController.getCart);
router.post('/items', validate(addToCartSchema), cartController.addToCart);
router.patch('/items/:cartKey', validate(updateCartItemSchema), cartController.updateCartItem);
router.delete('/items/:cartKey', cartController.removeCartItem);
router.delete('/clear', cartController.clearCart);
router.post('/coupon', validate(applyCouponSchema), cartController.applyCoupon);
router.delete('/coupon', cartController.removeCoupon);

module.exports = router;
