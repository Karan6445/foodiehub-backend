const express = require('express');
const wishlistController = require('../controllers/wishlist.controller');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', wishlistController.getWishlist);
router.post('/foods/:foodId/toggle', wishlistController.toggleFood);
router.post('/restaurants/:restaurantId/toggle', wishlistController.toggleRestaurant);

module.exports = router;
