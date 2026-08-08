const express = require('express');
const User = require('../models/User');
const Admin = require('../models/Admin');
const VaultItem = require('../models/VaultItem');
const Activity = require('../models/Activity');
const { authenticateAdmin } = require('../middleware/auth');
const { logActivity, getClientIp } = require('../utils/activityLogger');

const router = express.Router();

router.use(authenticateAdmin);

// Admin profile
router.get('/me', async (req, res) => {
  return res.json({
    success: true,
    admin: req.admin.toSafeObject(),
  });
});

// Dashboard overview
router.get('/dashboard', async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalVaultItems,
      realItems,
      decoyItems,
      totalAdmins,
      recentActivities,
      loginReal,
      loginDecoy,
      loginFailed,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      VaultItem.countDocuments(),
      VaultItem.countDocuments({ isDecoy: false }),
      VaultItem.countDocuments({ isDecoy: true }),
      Admin.countDocuments(),
      Activity.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('user', 'name email')
        .populate('admin', 'name email'),
      Activity.countDocuments({ action: 'login_real' }),
      Activity.countDocuments({ action: 'login_decoy' }),
      Activity.countDocuments({ action: 'login_failed' }),
    ]);

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);
    const recentLogins = await Activity.countDocuments({
      action: { $in: ['login_real', 'login_decoy'] },
      createdAt: { $gte: last7Days },
    });

    return res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalVaultItems,
        realItems,
        decoyItems,
        totalAdmins,
        loginReal,
        loginDecoy,
        loginFailed,
        recentLogins,
      },
      recentActivities,
    });
  } catch (err) {
    console.error('Admin dashboard error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

// List users
router.get('/users', async (req, res) => {
  try {
    const { search, status } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const users = await User.find(filter).sort({ createdAt: -1 }).select('-password -decoyPassword -recoveryAnswer');

    const withCounts = await Promise.all(
      users.map(async (u) => {
        const realCount = await VaultItem.countDocuments({ user: u._id, isDecoy: false });
        const decoyCount = await VaultItem.countDocuments({ user: u._id, isDecoy: true });
        return {
          ...u.toSafeObject(),
          realVaultCount: realCount,
          decoyVaultCount: decoyCount,
        };
      })
    );

    return res.json({ success: true, users: withCounts, count: withCounts.length });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

// Get single user with vault summary
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -decoyPassword -recoveryAnswer');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const [realItems, decoyItems, activities] = await Promise.all([
      VaultItem.find({ user: user._id, isDecoy: false }).sort({ createdAt: -1 }),
      VaultItem.find({ user: user._id, isDecoy: true }).sort({ createdAt: -1 }),
      Activity.find({ user: user._id }).sort({ createdAt: -1 }).limit(50),
    ]);

    const mapItem = (item) => ({
      _id: item._id,
      title: item.title,
      description: item.description,
      category: item.category,
      originalName: item.originalName,
      fileType: item.fileType,
      fileSize: item.fileSize,
      hasFile: Boolean(item.fileName),
      isDecoy: item.isDecoy,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });

    return res.json({
      success: true,
      user: user.toSafeObject(),
      realVault: realItems.map(mapItem),
      decoyVault: decoyItems.map(mapItem),
      activities,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

// Toggle user active status
router.patch('/users/:id/status', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive boolean required' });
    }

    user.isActive = isActive;
    await user.save();

    await logActivity({
      admin: req.admin._id,
      user: user._id,
      action: 'user_status_change',
      details: `Admin ${req.admin.email} set user ${user.email} to ${isActive ? 'active' : 'inactive'}`,
      ipAddress: getClientIp(req),
    });

    return res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'}`,
      user: user.toSafeObject(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update user status' });
  }
});

// Delete user and their vault data
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await VaultItem.deleteMany({ user: user._id });
    await user.deleteOne();

    await logActivity({
      admin: req.admin._id,
      action: 'user_status_change',
      details: `Admin ${req.admin.email} deleted user ${user.email}`,
      ipAddress: getClientIp(req),
    });

    return res.json({ success: true, message: 'User and vault data deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete user' });
  }
});

// Activities / security events
router.get('/activities', async (req, res) => {
  try {
    const { action, userId, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (userId) filter.user = userId;

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    const lim = Math.min(100, parseInt(limit, 10) || 50);

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(lim)
        .populate('user', 'name email')
        .populate('admin', 'name email'),
      Activity.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      activities,
      total,
      page: parseInt(page, 10) || 1,
      pages: Math.ceil(total / lim),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch activities' });
  }
});

// All vault records overview
router.get('/vaults', async (req, res) => {
  try {
    const { type, search } = req.query;
    const filter = {};
    if (type === 'real') filter.isDecoy = false;
    if (type === 'decoy') filter.isDecoy = true;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { originalName: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await VaultItem.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .select('-content');

    return res.json({
      success: true,
      items: items.map((item) => ({
        _id: item._id,
        title: item.title,
        description: item.description,
        category: item.category,
        originalName: item.originalName,
        fileType: item.fileType,
        fileSize: item.fileSize,
        hasFile: Boolean(item.fileName),
        isDecoy: item.isDecoy,
        user: item.user,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
      count: items.length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch vault records' });
  }
});

// System reports
router.get('/reports', async (req, res) => {
  try {
    const users = await User.find().select('name email isActive lastLogin lastLoginType createdAt');
    const activitiesByAction = await Activity.aggregate([
      { $group: { _id: '$action', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const vaultByCategory = await VaultItem.aggregate([
      {
        $group: {
          _id: { category: '$category', isDecoy: '$isDecoy' },
          count: { $sum: 1 },
          totalSize: { $sum: '$fileSize' },
        },
      },
    ]);

    const dailyLogins = await Activity.aggregate([
      {
        $match: {
          action: { $in: ['login_real', 'login_decoy', 'login_failed'] },
        },
      },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            action: '$action',
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': -1 } },
      { $limit: 60 },
    ]);

    const securityEvents = await Activity.find({
      action: { $in: ['login_decoy', 'login_failed', 'recovery_attempt'] },
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .populate('user', 'name email');

    return res.json({
      success: true,
      report: {
        generatedAt: new Date(),
        users: {
          total: users.length,
          active: users.filter((u) => u.isActive).length,
          list: users,
        },
        activitiesByAction,
        vaultByCategory,
        dailyLogins,
        securityEvents,
        totals: {
          realVaultItems: await VaultItem.countDocuments({ isDecoy: false }),
          decoyVaultItems: await VaultItem.countDocuments({ isDecoy: true }),
          totalActivities: await Activity.countDocuments(),
        },
      },
    });
  } catch (err) {
    console.error('Reports error:', err);
    return res.status(500).json({ success: false, message: 'Failed to generate reports' });
  }
});

// List admins
router.get('/admins', async (req, res) => {
  try {
    const admins = await Admin.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      admins: admins.map((a) => a.toSafeObject()),
      count: admins.length,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch admins' });
  }
});

// Add admin
router.post('/admins', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
      });
    }

    const existing = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An admin with this email already exists',
      });
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    await logActivity({
      admin: req.admin._id,
      action: 'admin_created',
      details: `Admin ${req.admin.email} created new admin ${admin.email}`,
      ipAddress: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: admin.toSafeObject(),
    });
  } catch (err) {
    console.error('Add admin error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create admin' });
  }
});

// Toggle admin status
router.patch('/admins/:id/status', async (req, res) => {
  try {
    if (req.params.id === req.admin._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account',
      });
    }

    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found' });
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isActive boolean required' });
    }

    admin.isActive = isActive;
    await admin.save();

    return res.json({
      success: true,
      message: `Admin ${isActive ? 'activated' : 'deactivated'}`,
      admin: admin.toSafeObject(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update admin' });
  }
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    await logActivity({
      admin: req.admin._id,
      action: 'admin_logout',
      details: `Admin ${req.admin.email} logged out`,
      ipAddress: getClientIp(req),
    });
    return res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    return res.json({ success: true, message: 'Logged out' });
  }
});

module.exports = router;
