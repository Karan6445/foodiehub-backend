const { z } = require('zod');

const placeOrderSchema = z.object({
  paymentMethod: z.enum(['Cash on Delivery', 'UPI', 'Credit / Debit Card'], {
    errorMap: () => ({ message: 'Select a valid payment method' }),
  }),
  deliveryAddress: z
    .string()
    .trim()
    .min(8, 'Please select or enter a valid delivery address')
    .max(300),
  deliveryInstructions: z.string().trim().max(300).optional().default(''),
  couponCode: z.string().trim().max(30).optional().nullable(),
});

const updateOrderStatusSchema = z.object({
  status: z
    .enum(['placed', 'accepted', 'preparing', 'outForDelivery', 'delivered', 'cancelled'])
    .optional(),
});

module.exports = { placeOrderSchema, updateOrderStatusSchema };
