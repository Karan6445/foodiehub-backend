const { z } = require('zod');

const phoneRegex = /^[+]?[0-9\s\-()]{10,16}$/;

const avatarUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
    'Invalid profile picture format'
  )
  .refine((val) => val.length <= 2_500_000, 'Profile picture is too large (max ~1.8 MB)');

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be at most 80 characters')
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Please enter a valid 10-digit phone number')
    .optional(),
  avatarUrl: avatarUrlSchema.optional(),
  notificationsEnabled: z.boolean().optional(),
});

const addressSchema = z.object({
  label: z.enum(['Home', 'Work', 'Other']).default('Home'),
  fullAddress: z
    .string()
    .trim()
    .min(5, 'Please enter a complete street/house address')
    .max(200, 'Address is too long'),
  landmark: z.string().trim().max(120).optional().default(''),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(80),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{5,6}$/, 'Enter a valid 5 or 6-digit pincode'),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
});

const selectAddressSchema = z.object({
  addressId: z.string().trim().min(1, 'Address ID is required'),
});

module.exports = { updateProfileSchema, addressSchema, selectAddressSchema };
