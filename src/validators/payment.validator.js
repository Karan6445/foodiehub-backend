const { z } = require('zod');

const createRazorpayOrderSchema = z.object({
  couponCode: z.string().trim().max(30).optional().nullable(),
});

const verifyRazorpayPaymentSchema = z.object({
  razorpayOrderId: z.string().trim().min(5, 'Razorpay order ID is required'),
  razorpayPaymentId: z.string().trim().min(5, 'Razorpay payment ID is required'),
  razorpaySignature: z.string().trim().min(10, 'Razorpay signature is required'),
  deliveryAddress: z
    .string()
    .trim()
    .min(8, 'Please select or enter a valid delivery address')
    .max(300),
  deliveryInstructions: z.string().trim().max(300).optional().default(''),
  couponCode: z.string().trim().max(30).optional().nullable(),
});

const testCompleteRazorpaySchema = z.object({
  razorpayOrderId: z.string().trim().min(5, 'Razorpay order ID is required'),
  deliveryAddress: z
    .string()
    .trim()
    .min(8, 'Please select or enter a valid delivery address')
    .max(300),
  deliveryInstructions: z.string().trim().max(300).optional().default(''),
  couponCode: z.string().trim().max(30).optional().nullable(),
  methodLabel: z.string().trim().max(60).optional(),
});

module.exports = {
  createRazorpayOrderSchema,
  verifyRazorpayPaymentSchema,
  testCompleteRazorpaySchema,
};
