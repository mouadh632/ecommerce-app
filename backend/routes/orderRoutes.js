const express = require('express');
const { createOrder, getOrders, assignDeliveryPerson, markAsDelivered, getOrderById, getOrderReceiptPdf, getSalesOverview } = require('../controllers/orderController');
const { protect, admin } = require('../middleware/auth');
const User = require('../models/User');
const Order = require('../models/Order');

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/', protect, getOrders);
router.get('/sales-overview', protect, admin, getSalesOverview);
router.get('/:id', protect, getOrderById);
router.get('/:id/receipt-pdf', protect, getOrderReceiptPdf);
router.put('/:id/assign', protect, assignDeliveryPerson);
router.put('/:id/delivered', protect, markAsDelivered);
router.get('/analytics/deliveries', protect, async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    // Total delivered orders
    const deliveredOrders = await Order.find({ status: 'Delivered' }).populate('deliveryPerson');
    const totalDelivered = deliveredOrders.length;
    // Average delivery time (in hours)
    let totalTime = 0, count = 0;
    deliveredOrders.forEach(order => {
      const assigned = order.statusHistory.find(h => h.status === 'Assigned');
      const delivered = order.statusHistory.find(h => h.status === 'Delivered');
      if (assigned && delivered) {
        totalTime += (new Date(delivered.timestamp) - new Date(assigned.timestamp));
        count++;
      }
    });
    const avgDeliveryTime = count ? (totalTime / count / (1000 * 60 * 60)).toFixed(2) : null;
    // Deliveries per person
    const perPersonMap = {};
    deliveredOrders.forEach(order => {
      if (order.deliveryPerson) {
        const id = order.deliveryPerson._id.toString();
        if (!perPersonMap[id]) {
          perPersonMap[id] = { _id: id, name: order.deliveryPerson.name, email: order.deliveryPerson.email, count: 0 };
        }
        perPersonMap[id].count++;
      }
    });
    const perPerson = Object.values(perPersonMap);
    res.json({ totalDelivered, avgDeliveryTime, perPerson });
  } catch (err) {
    next(err);
  }
});

module.exports = router; 