const Order = require('../models/Order');
const mongoose = require('mongoose');
const Product = require('../models/Product'); // Import Product model
const Notification = require('../models/Notification');
const sendEmail = require('../utils/sendEmail');
const generateReceiptPdf = require('../utils/generateReceiptPdf');
const fs = require('fs');
const path = require('path');

// POST /api/orders - Create a new order
exports.createOrder = async (req, res, next) => {
  try {
    console.log('Order payload:', req.body); // Debug log
    const { shipping, items, total, paymentMethod, card } = req.body;
    // Always set the user field if authenticated
    const user = req.user ? req.user.id : null;

    // STOCK VALIDATION: Check if any item quantity exceeds product stock
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(400).json({ message: `Product not found: ${item.product}` });
      }
      if (item.quantity > product.stock) {
        return res.status(400).json({ message: `Not enough stock for product: ${product.name}` });
      }
    }

    // ROUND ROBIN DELIVERY ASSIGNMENT
    const User = require('../models/User');
    const deliveryUsers = await User.find({ role: 'delivery' });
    let deliveryPerson = null;
    if (deliveryUsers.length > 0) {
      // Track last assigned delivery person in a file
      const rrFile = path.join(__dirname, '../.delivery_rr');
      let lastIdx = -1;
      if (fs.existsSync(rrFile)) {
        try {
          lastIdx = parseInt(fs.readFileSync(rrFile, 'utf-8'), 10);
        } catch {}
      }
      const nextIdx = (lastIdx + 1) % deliveryUsers.length;
      deliveryPerson = deliveryUsers[nextIdx]._id;
      fs.writeFileSync(rrFile, String(nextIdx));
    }

    const order = await Order.create({ user, shipping, items, total, paymentMethod, card, deliveryPerson });

    // Update product stock and notify admins if needed
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (product) {
        // Prevent negative stock
        const newStock = Math.max(0, product.stock - item.quantity);
        const prevStock = product.stock;
        product.stock = newStock;

        // Reset notification flags if stock goes above thresholds
        if (newStock > 10 && product.notifiedLowStock) product.notifiedLowStock = false;
        if (newStock > 0 && product.notifiedOutOfStock) product.notifiedOutOfStock = false;

        // Notify admins if stock drops from above 10 to 10 or below for the first time
        if (prevStock > 10 && newStock <= 10 && !product.notifiedLowStock) {
          const admins = await User.find({ role: 'admin' });
          console.log(`Notifying admins about low stock for product ${product.name} (stock: ${newStock})`);
          console.log('Admins:', admins.map(a => a.email || a._id));
          await Promise.all(admins.map(admin => Notification.create({
            user: admin._id,
            message: `Stock for product "${product.name}" is low (${newStock} left).`,
            type: 'low_stock',
          })));
          product.notifiedLowStock = true;
        }
        // Notify admins if stock drops from above 0 to 0 for the first time
        if (prevStock > 0 && newStock === 0 && !product.notifiedOutOfStock) {
          const admins = await User.find({ role: 'admin' });
          console.log(`Notifying admins about OUT OF STOCK for product ${product.name}`);
          console.log('Admins:', admins.map(a => a.email || a._id));
          await Promise.all(admins.map(admin => Notification.create({
            user: admin._id,
            message: `Product "${product.name}" is out of stock!`,
            type: 'out_of_stock',
          })));
          product.notifiedOutOfStock = true;
        }
        await product.save();
      }
    }

    // Send PDF receipt to admin(s)
    const adminEmail = process.env.ADMIN_EMAIL || process.env.GMAIL_USER;
    const pdfBuffer = await generateReceiptPdf(order);
    await sendEmail({
      to: adminEmail,
      subject: `New Order Receipt - Order #${order._id}`,
      html: `<p>A new order has been placed. See the attached receipt.</p>`,
      attachments: [
        {
          filename: `receipt-${order._id}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders - Get all orders (admin) or user orders
exports.getOrders = async (req, res, next) => {
  try {
    const mine = req.query.mine === 'true';
    let orders;
    if (mine && req.user) {
      // Always return only the current user's orders
      orders = await Order.find({ user: new mongoose.Types.ObjectId(req.user.id) }).sort({ createdAt: -1 });
    } else if (req.user && req.user.role === 'admin') {
      orders = await Order.find().populate('user deliveryPerson').sort({ createdAt: -1 });
    } else if (req.user && req.user.role === 'delivery') {
      // Delivery person: only orders assigned to them
      orders = await Order.find({ deliveryPerson: req.user.id }).populate('user').sort({ createdAt: -1 });
    } else if (req.user) {
      orders = await Order.find({ user: new mongoose.Types.ObjectId(req.user.id) }).sort({ createdAt: -1 });
    } else {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id - Get a single order by ID
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user deliveryPerson');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    // Only allow access if admin, delivery person assigned, or the user who placed the order
    if (
      req.user.role !== 'admin' &&
      req.user.role !== 'delivery' &&
      (!order.user || order.user._id.toString() !== req.user.id)
    ) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
};

exports.assignDeliveryPerson = async (req, res, next) => {
  try {
    const { deliveryPerson } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    order.deliveryPerson = deliveryPerson;
    order.statusHistory.push({ status: 'Assigned', user: req.user.id });
    await order.save();
    await order.populate('deliveryPerson user');
    // Notify delivery person
    await Notification.create({
      user: deliveryPerson,
      message: `You have been assigned a new order to deliver (Order #${order._id}).`,
      type: 'assignment',
    });
    // Notify customer
    if (order.user) {
      await Notification.create({
        user: order.user._id || order.user,
        message: `Your order #${order._id} has been assigned to a delivery person.`,
        type: 'assignment',
      });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
};

exports.markAsDelivered = async (req, res, next) => {
  try {
    // Only allow if the order is assigned to this delivery person
    const order = await Order.findOne({ _id: req.params.id, deliveryPerson: req.user.id }).populate('user');
    if (!order) {
      return res.status(404).json({ message: 'Order not found or not assigned to you' });
    }
    order.status = 'Delivered';
    order.statusHistory.push({ status: 'Delivered', user: req.user.id });
    await order.save();
    // Notify all admins
    const User = require('../models/User');
    const admins = await User.find({ role: 'admin' });
    await Promise.all(admins.map(admin => Notification.create({
      user: admin._id,
      message: `Order #${order._id} has been marked as delivered by ${req.user.name || req.user.email}.`,
      type: 'delivered',
    })));
    // Notify customer
    if (order.user) {
      await Notification.create({
        user: order.user._id || order.user,
        message: `Your order #${order._id} has been delivered!`,
        type: 'delivered',
      });
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
};

exports.getOrderReceiptPdf = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const pdfBuffer = await generateReceiptPdf(order);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename=receipt-${order._id}.pdf`,
    });
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};

// SALES OVERVIEW ENDPOINT
// GET /api/orders/sales-overview
exports.getSalesOverview = async (req, res) => {
  try {
    const period = req.query.period || 'day';
    const { startDate, endDate, category, product, status, paymentMethod } = req.query;
    let dateFormat, rangeStart, rangeEnd;
    const now = new Date();
    if (period === 'day') {
      dateFormat = "%Y-%m-%d";
      rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    } else if (period === 'week') {
      dateFormat = "%Y-%U";
      rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7*7);
    } else if (period === 'month') {
      dateFormat = "%Y-%m";
      rangeStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    } else if (period === 'year') {
      dateFormat = "%Y";
      rangeStart = new Date(now.getFullYear() - 4, 0, 1);
    } else {
      dateFormat = "%Y-%m-%d";
      rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    }
    rangeEnd = now;
    // Override with custom date range if provided
    if (startDate) rangeStart = new Date(startDate);
    if (endDate) rangeEnd = new Date(endDate);

    // Build match filter
    const match = { };
    if (status) match.status = status;
    else match.status = 'Delivered';
    match.createdAt = { $gte: rangeStart, $lte: rangeEnd };
    if (paymentMethod) match.paymentMethod = paymentMethod;

    // For category/product filter, need to lookup products
    let productIds;
    if (category) {
      const products = await Product.find({ category });
      productIds = products.map(p => p._id);
    }
    if (product) {
      productIds = [new mongoose.Types.ObjectId(product)];
    }
    // If filtering by product/category, add to match for items.product
    let itemMatch = {};
    if (productIds) {
      itemMatch['items.product'] = { $in: productIds };
    }

    // Total sales
    const totalSalesAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: null, total: { $sum: "$total" } } }
    ]);
    const totalSales = totalSalesAgg[0]?.total || 0;

    // Order count
    const orderCount = await Order.countDocuments({ ...match, ...itemMatch });

    // Products sold
    const productsSoldAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $unwind: "$items" },
      ...(productIds ? [{ $match: { 'items.product': { $in: productIds } } }] : []),
      { $group: { _id: null, total: { $sum: "$items.quantity" } } }
    ]);
    const productsSold = productsSoldAgg[0]?.total || 0;

    // Sales by period
    const salesByPeriod = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: {
        _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
        total: { $sum: "$total" }
      }},
      { $sort: { _id: 1 } }
    ]);

    // Average order value
    const avgOrderValue = orderCount ? (totalSales / orderCount) : 0;

    // Top customer(s)
    const topCustomerAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: "$user", total: { $sum: "$total" }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
      { $limit: 1 }
    ]);
    let topCustomer = null;
    if (topCustomerAgg[0]?._id) {
      const user = await mongoose.model('User').findById(topCustomerAgg[0]._id);
      topCustomer = { name: user?.name || user?.email || 'N/A', total: topCustomerAgg[0].total, orders: topCustomerAgg[0].count };
    }

    // Top categories
    const topCategoriesAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $unwind: "$items" },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "prod" } },
      { $unwind: "$prod" },
      { $group: { _id: "$prod.category", total: { $sum: "$items.price" } } },
      { $lookup: { from: "categories", localField: "_id", foreignField: "_id", as: "cat" } },
      { $unwind: "$cat" },
      { $project: { _id: 0, category: "$cat.name", total: 1 } },
      { $sort: { total: -1 } },
      { $limit: 3 }
    ]);

    // Order status breakdown
    const statusBreakdown = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    // Sales growth rate (compare current period to previous period)
    let prevRangeStart, prevRangeEnd;
    if (period === 'day') {
      prevRangeStart = new Date(rangeStart.getTime() - 7*24*60*60*1000);
      prevRangeEnd = new Date(rangeStart.getTime() - 1*24*60*60*1000);
    } else if (period === 'week') {
      prevRangeStart = new Date(rangeStart.getTime() - 7*7*24*60*60*1000);
      prevRangeEnd = new Date(rangeStart.getTime() - 1*7*24*60*60*1000);
    } else if (period === 'month') {
      prevRangeStart = new Date(rangeStart);
      prevRangeStart.setMonth(prevRangeStart.getMonth() - 12);
      prevRangeEnd = new Date(rangeStart);
      prevRangeEnd.setDate(prevRangeEnd.getDate() - 1);
    } else if (period === 'year') {
      prevRangeStart = new Date(rangeStart);
      prevRangeStart.setFullYear(prevRangeStart.getFullYear() - 5);
      prevRangeEnd = new Date(rangeStart);
      prevRangeEnd.setDate(prevRangeEnd.getDate() - 1);
    }
    let prevSales = 0;
    if (prevRangeStart && prevRangeEnd) {
      const prevSalesAgg = await Order.aggregate([
        { $match: { ...match, ...itemMatch, createdAt: { $gte: prevRangeStart, $lte: prevRangeEnd } } },
        { $group: { _id: null, total: { $sum: "$total" } } }
      ]);
      prevSales = prevSalesAgg[0]?.total || 0;
    }
    let salesGrowthRate = 0;
    if (prevSales > 0) {
      salesGrowthRate = ((totalSales - prevSales) / prevSales) * 100;
    }

    // Repeat customer rate
    const customerOrderCounts = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: "$user", count: { $sum: 1 } } },
    ]);
    const repeatCustomers = customerOrderCounts.filter(c => c.count > 1).length;
    const totalCustomers = customerOrderCounts.length;
    const repeatCustomerRate = totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

    // New vs. returning customers
    const newCustomers = customerOrderCounts.filter(c => c.count === 1).length;
    const returningCustomers = repeatCustomers;

    // Average items per order
    const avgItemsAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $unwind: "$items" },
      { $group: { _id: "$_id", itemCount: { $sum: "$items.quantity" } } },
    ]);
    const avgItemsPerOrder = orderCount > 0 ? (avgItemsAgg.reduce((sum, o) => sum + o.itemCount, 0) / orderCount) : 0;

    // Most/least popular product
    const productSalesAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $unwind: "$items" },
      { $group: { _id: "$items.product", totalSold: { $sum: "$items.quantity" } } },
      { $sort: { totalSold: -1 } },
    ]);
    let mostPopularProduct = null, leastPopularProduct = null;
    if (productSalesAgg.length > 0) {
      const most = await Product.findById(productSalesAgg[0]._id);
      mostPopularProduct = most ? { name: most.name, totalSold: productSalesAgg[0].totalSold } : null;
      const leastIdx = productSalesAgg.length - 1;
      const least = await Product.findById(productSalesAgg[leastIdx]._id);
      leastPopularProduct = least ? { name: least.name, totalSold: productSalesAgg[leastIdx].totalSold } : null;
    }

    // Revenue by payment method
    const revenueByPayment = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: "$paymentMethod", total: { $sum: "$total" } } },
    ]);

    // Revenue by day of week
    const revenueByDayOfWeek = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: {
        _id: { $dayOfWeek: "$createdAt" },
        total: { $sum: "$total" }
      } },
      { $sort: { _id: 1 } }
    ]);

    // Order fulfillment time (if delivered)
    const fulfillmentAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch, status: "Delivered" } },
      { $project: {
        createdAt: 1,
        deliveredAt: {
          $let: {
            vars: {
              delivered: {
                $arrayElemAt: [
                  {
                    $filter: {
                      input: "$statusHistory",
                      as: "s",
                      cond: { $eq: ["$$s.status", "Delivered"] }
                    }
                  },
                  -1
                ]
              }
            },
            in: "$$delivered.timestamp"
          }
        }
      } },
      { $project: {
        fulfillmentTime: { $subtract: ["$deliveredAt", "$createdAt"] }
      } }
    ]);
    const avgFulfillmentTime = fulfillmentAgg.length > 0 ? (fulfillmentAgg.reduce((sum, f) => sum + f.fulfillmentTime, 0) / fulfillmentAgg.length) : 0;

    // Customer lifetime value (top 5)
    const clvAgg = await Order.aggregate([
      { $match: { ...match, ...itemMatch } },
      { $group: { _id: "$user", total: { $sum: "$total" } } },
      { $sort: { total: -1 } },
      { $limit: 5 }
    ]);
    const clv = await Promise.all(clvAgg.map(async c => {
      const user = await mongoose.model('User').findById(c._id);
      return { name: user?.name || user?.email || 'N/A', total: c.total };
    }));

    // Refund/return rate (if you track returns)
    // For now, assume status 'Refunded' or 'Returned' means a return
    const totalOrders = await Order.countDocuments({ ...match, ...itemMatch });
    const returnedOrders = await Order.countDocuments({ ...match, ...itemMatch, status: { $in: ["Refunded", "Returned"] } });
    const refundReturnRate = totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0;

    res.json({
      totalSales,
      orderCount,
      productsSold,
      salesByPeriod,
      avgOrderValue,
      topCustomer,
      topCategories: topCategoriesAgg,
      statusBreakdown,
      salesGrowthRate,
      repeatCustomerRate,
      newCustomers,
      returningCustomers,
      avgItemsPerOrder,
      mostPopularProduct,
      leastPopularProduct,
      revenueByPayment,
      revenueByDayOfWeek,
      avgFulfillmentTime,
      clv,
      refundReturnRate
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch sales overview", error: err.message });
  }
}; 