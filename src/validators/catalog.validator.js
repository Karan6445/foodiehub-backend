const { z } = require('zod');

const restaurantQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  openOnly: z.enum(['true', 'false']).optional(),
  vegOnly: z.enum(['true', 'false']).optional(),
  freeDelivery: z.enum(['true', 'false']).optional(),
  sort: z.enum(['popularity', 'rating', 'price', 'deliveryTime']).optional(),
});

const foodQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  restaurantId: z.string().trim().optional(),
  vegOnly: z.enum(['true', 'false']).optional(),
  popular: z.enum(['true', 'false']).optional(),
  recommended: z.enum(['true', 'false']).optional(),
  special: z.enum(['true', 'false']).optional(),
});

module.exports = { restaurantQuerySchema, foodQuerySchema };
