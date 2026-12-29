const express = require('express');
const paymentController = require('../controllers/payment.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createRazorpayOrderSchema,
  verifyRazorpayPaymentSchema,
  testCompleteRazorpaySchema,
} = require('../validators/payment.validator');

const router = express.Router();

router.use(protect);
router.post(
  '/razorpay/create-order',
  validate(createRazorpayOrderSchema),
  paymentController.createRazorpayOrder
);
router.post(
  '/razorpay/verify',
  validate(verifyRazorpayPaymentSchema),
  paymentController.verifyRazorpayPayment
);
router.post(
  '/razorpay/test-complete',
  validate(testCompleteRazorpaySchema),
  paymentController.testCompleteRazorpayPayment
);

module.exports = router;
