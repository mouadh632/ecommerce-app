const express = require('express');
const { getAllUsers, deleteUser, createUser, verifyAdminUser } = require('../controllers/userController');
const { protect, admin } = require('../middleware/auth');
const Notification = require('../models/Notification');
const router = express.Router();

router.get('/', protect, admin, getAllUsers);
router.post('/', protect, admin, createUser);
router.delete('/:id', protect, admin, deleteUser);
router.put('/:id', protect, admin, require('../controllers/userController').updateUser);

// Public route for admin-created user verification
router.get('/verify-admin/:token', verifyAdminUser);

router.get('/:id/notifications', protect, async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const notifications = await Notification.find({ user: req.params.id }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/notifications/:notifId/read', protect, async (req, res, next) => {
  try {
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.notifId, user: req.params.id },
      { read: true },
      { new: true }
    );
    if (!notif) return res.status(404).json({ message: 'Notification not found' });
    res.json(notif);
  } catch (err) {
    next(err);
  }
});

// Common notifications for all admins
router.get('/notifications/admin', protect, admin, async (req, res, next) => {
  try {
    // Get the latest 50 notifications for admins (not per-user)
    const notifications = await Notification.find({})
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
