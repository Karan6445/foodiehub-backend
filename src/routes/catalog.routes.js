const express = require('express');
const catalogController = require('../controllers/catalog.controller');
const validate = require('../middleware/validate');
const {
  restaurantQuerySchema,
  foodQuerySchema,
} = require('../validators/catalog.validator');

const router = express.Router();

router.get('/categories', catalogController.getCategories);
router.get('/restaurants', validate(restaurantQuerySchema, 'query'), catalogController.getRestaurants);
router.get('/restaurants/:id', catalogController.getRestaurantById);
router.get('/foods', validate(foodQuerySchema, 'query'), catalogController.getFoods);
router.get('/foods/:id', catalogController.getFoodById);
router.get('/coupons', catalogController.getCoupons);

module.exports = router;
