const express = require('express');
const User = require('../models/User');
const Admin = require('../models/Admin');
const { generateToken } = require('../middleware/auth');
const { logActivity, getClientIp } = require('../utils/activityLogger');

const router = express.Router();

// User Registration
router.post('/user/register', async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      decoyPassword,
      recoveryQuestion,
      recoveryAnswer,
      phone,
    } = req.body;

    if (!name || !email || !password || !decoyPassword || !recoveryQuestion || !recoveryAnswer) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided',
      });
    }

    if (password === decoyPassword) {
      return res.status(400).json({
        success: false,
        message: 'Real password and decoy password must be different',
      });
    }

    if (password.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 3 characters',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      decoyPassword,
      recoveryQuestion,
      recoveryAnswer,
      phone: phone || '',
    });

    await logActivity({
      user: user._id,
      action: 'register',
      details: `New user registered: ${user.email}`,
      ipAddress: getClientIp(req),
    });

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please login with your password.',
      user: user.toSafeObject(),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed' });
  }
});

// User Login (real or decoy)
router.post('/user/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      await logActivity({
        action: 'login_failed',
        details: `Failed login attempt for email: ${email}`,
        ipAddress: getClientIp(req),
        metadata: { email },
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact admin.',
      });
    }

    const isReal = await user.comparePassword(password);
    const isDecoy = !isReal ? await user.compareDecoyPassword(password) : false;

    if (!isReal && !isDecoy) {
      await logActivity({
        user: user._id,
        action: 'login_failed',
        details: `Failed login for ${user.email}`,
        ipAddress: getClientIp(req),
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const vaultMode = isReal ? 'real' : 'decoy';

    user.lastLogin = new Date();
    user.lastLoginType = vaultMode;
    await user.save();

    await logActivity({
      user: user._id,
      action: vaultMode === 'real' ? 'login_real' : 'login_decoy',
      details:
        vaultMode === 'real'
          ? `User ${user.email} logged into real vault`
          : `User ${user.email} logged into decoy vault`,
      vaultType: vaultMode,
      ipAddress: getClientIp(req),
    });

    const token = generateToken({
      id: user._id.toString(),
      role: 'user',
      vaultMode,
      email: user.email,
    });

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      vaultMode,
      user: user.toSafeObject(),
    });
  } catch (err) {
    console.error('User login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
});

// Admin Login
router.post('/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    if (!admin.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Admin account is deactivated',
      });
    }

    const valid = await admin.comparePassword(password);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    admin.lastLogin = new Date();
    await admin.save();

    await logActivity({
      admin: admin._id,
      action: 'admin_login',
      details: `Admin ${admin.email} logged in`,
      ipAddress: getClientIp(req),
    });

    const token = generateToken({
      id: admin._id.toString(),
      role: 'admin',
      email: admin.email,
    });

    return res.json({
      success: true,
      message: 'Admin login successful',
      token,
      admin: admin.toSafeObject(),
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed' });
  }
});

// Account recovery - get question
router.post('/user/recovery/question', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    return res.json({
      success: true,
      recoveryQuestion: user.recoveryQuestion,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch recovery question' });
  }
});

// Account recovery - reset passwords
router.post('/user/recovery/reset', async (req, res) => {
  try {
    const { email, recoveryAnswer, newPassword, newDecoyPassword } = req.body;

    if (!email || !recoveryAnswer || !newPassword || !newDecoyPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
      });
    }

    if (newPassword === newDecoyPassword) {
      return res.status(400).json({
        success: false,
        message: 'Real password and decoy password must be different',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    const answerValid = await user.compareRecoveryAnswer(recoveryAnswer);
    if (!answerValid) {
      await logActivity({
        user: user._id,
        action: 'recovery_attempt',
        details: `Failed recovery attempt for ${user.email}`,
        ipAddress: getClientIp(req),
      });
      return res.status(401).json({
        success: false,
        message: 'Incorrect recovery answer',
      });
    }

    user.password = newPassword;
    user.decoyPassword = newDecoyPassword;
    await user.save();

    await logActivity({
      user: user._id,
      action: 'recovery_success',
      details: `Password recovered successfully for ${user.email}`,
      ipAddress: getClientIp(req),
    });

    return res.json({
      success: true,
      message: 'Passwords reset successfully. Please login with your new password.',
    });
  } catch (err) {
    console.error('Recovery error:', err);
    return res.status(500).json({ success: false, message: 'Recovery failed' });
  }
});

module.exports = router;
