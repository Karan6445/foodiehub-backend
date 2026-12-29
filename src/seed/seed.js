const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Category = require('../models/Category');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const Coupon = require('../models/Coupon');
const User = require('../models/User');
const Order = require('../models/Order');
const { categories, restaurants, foods, coupons } = require('./seedData');

async function seed() {
  await connectDB();

  for (const cat of categories) {
    await Category.findOneAndUpdate({ id: cat.id }, cat, { upsert: true, new: true });
  }
  for (const rest of restaurants) {
    await Restaurant.findOneAndUpdate({ id: rest.id }, rest, { upsert: true, new: true });
  }
  for (const food of foods) {
    await Food.findOneAndUpdate({ id: food.id }, food, { upsert: true, new: true });
  }
  for (const coupon of coupons) {
    await Coupon.findOneAndUpdate({ code: coupon.code }, coupon, { upsert: true, new: true });
  }

  let demoUser = await User.findOne({ email: 'aarav.sharma@foodiehub.in' });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash('foodie123', 10);
    demoUser = await User.create({
      name: 'Aarav Sharma',
      email: 'aarav.sharma@foodiehub.in',
      phone: '+91 98765 43210',
      passwordHash,
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      selectedAddressId: 'addr_1',
      addresses: [
        {
          id: 'addr_1',
          label: 'Home',
          fullAddress: '14 Palm Grove Apt, 100ft Road',
          landmark: 'Metro Station',
          city: 'Bengaluru',
          pincode: '560038',
        },
        {
          id: 'addr_2',
          label: 'Work',
          fullAddress: 'Floor 6, Horizon Tech Park, ORR',
          landmark: 'Bellandur Lake',
          city: 'Bengaluru',
          pincode: '560103',
        },
      ],
      wishlistFoodIds: ['food_1', 'food_6'],
      favoriteRestaurantIds: ['rest_1', 'rest_4'],
    });
  }

  const orderCount = await Order.countDocuments({ userId: demoUser._id });
  if (orderCount === 0) {
    const pizza = foods.find((f) => f.id === 'food_1');
    const fries = foods.find((f) => f.id === 'food_13');
    const biryani = foods.find((f) => f.id === 'food_6');
    const dosa = foods.find((f) => f.id === 'food_9');
    const rest1 = restaurants.find((r) => r.id === 'rest_1');
    const rest2 = restaurants.find((r) => r.id === 'rest_2');
    const rest4 = restaurants.find((r) => r.id === 'rest_4');

    await Order.insertMany([
      {
        userId: demoUser._id,
        orderNumber: 'FH-2026-4812',
        restaurantId: rest2.id,
        restaurantName: rest2.name,
        restaurantImageUrl: rest2.coverImageUrl,
        restaurantAddress: rest2.address,
        items: [
          { cartKey: 'seed_1', food: pizza, quantity: 1, selectedSize: 'Medium (10")', selectedAddons: [] },
          { cartKey: 'seed_2', food: fries, quantity: 1, selectedSize: 'Regular', selectedAddons: [] },
        ],
        subtotal: 538,
        deliveryFee: 0,
        taxes: 26.9,
        discount: 150,
        totalAmount: 414.9,
        paymentMethod: 'UPI',
        deliveryAddress: '14 Palm Grove Apt, 100ft Road, Near Metro Station, Bengaluru - 560038',
        couponCode: 'FOODIE30',
        placedAt: new Date(Date.now() - 14 * 60 * 1000),
        estimatedMinutes: 18,
        status: 'preparing',
      },
      {
        userId: demoUser._id,
        orderNumber: 'FH-2026-4729',
        restaurantId: rest1.id,
        restaurantName: rest1.name,
        restaurantImageUrl: rest1.coverImageUrl,
        restaurantAddress: rest1.address,
        items: [
          { cartKey: 'seed_3', food: biryani, quantity: 2, selectedSize: 'Half', selectedAddons: [] },
        ],
        subtotal: 658,
        deliveryFee: 0,
        taxes: 32.9,
        discount: 50,
        totalAmount: 640.9,
        paymentMethod: 'Cash on Delivery',
        deliveryAddress: '14 Palm Grove Apt, 100ft Road, Near Metro Station, Bengaluru - 560038',
        couponCode: 'WELCOME50',
        placedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        estimatedMinutes: 0,
        status: 'delivered',
      },
      {
        userId: demoUser._id,
        orderNumber: 'FH-2026-4610',
        restaurantId: rest4.id,
        restaurantName: rest4.name,
        restaurantImageUrl: rest4.coverImageUrl,
        restaurantAddress: rest4.address,
        items: [
          { cartKey: 'seed_4', food: dosa, quantity: 2, selectedSize: 'Regular', selectedAddons: [] },
        ],
        subtotal: 278,
        deliveryFee: 0,
        taxes: 13.9,
        discount: 0,
        totalAmount: 291.9,
        paymentMethod: 'Credit / Debit Card',
        deliveryAddress: '14 Palm Grove Apt, 100ft Road, Near Metro Station, Bengaluru - 560038',
        placedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        estimatedMinutes: 0,
        status: 'cancelled',
      },
    ]);
  }

  console.log(
    `Seeded MongoDB: ${categories.length} categories, ${restaurants.length} restaurants, ${foods.length} foods, ${coupons.length} coupons, demo user aarav.sharma@foodiehub.in / foodie123`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
