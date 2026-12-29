const express = require('express');
const orderController = require('../controllers/order.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { placeOrderSchema } = require('../validators/order.validator');

const router = express.Router();

router.use(protect);
router.get('/', orderController.getOrders);
router.post('/', validate(placeOrderSchema), orderController.placeOrder);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/advance', orderController.advanceOrderStatus);
router.patch('/:id/cancel', orderController.cancelOrder);

module.exports = router;
