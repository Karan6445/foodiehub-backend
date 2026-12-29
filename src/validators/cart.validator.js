const { z } = require('zod');

const addToCartSchema = z.object({
  foodId: z.string().trim().min(1, 'Food ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').max(30, 'Maximum 30 units per item').default(1),
  selectedSize: z.string().trim().min(1).default('Regular'),
  selectedAddonIds: z.array(z.string().trim()).optional().default([]),
  specialInstructions: z.string().trim().max(300, 'Instructions must be under 300 characters').optional().default(''),
});

const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0, 'Quantity cannot be negative').max(30, 'Maximum 30 units per item'),
});

const applyCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Please enter a coupon code')
    .max(30, 'Invalid coupon code'),
});

module.exports = { addToCartSchema, updateCartItemSchema, applyCouponSchema };
