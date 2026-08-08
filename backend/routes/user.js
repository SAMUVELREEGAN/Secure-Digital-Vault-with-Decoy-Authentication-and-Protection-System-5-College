const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const config = require('../config');
const VaultItem = require('../models/VaultItem');
const User = require('../models/User');
const { authenticateUser } = require('../middleware/auth');
const { encrypt, decrypt } = require('../utils/encryption');
const { logActivity, getClientIp } = require('../utils/activityLogger');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '..', config.UPLOAD_DIR);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (config.ALLOWED_FILE_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not allowed'));
    }
  },
});

router.use(authenticateUser);

function isDecoyMode(req) {
  return req.vaultMode === 'decoy';
}

// Get current user profile
router.get('/me', async (req, res) => {
  try {
    return res.json({
      success: true,
      user: req.user.toSafeObject(),
      vaultMode: req.vaultMode,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
});

// Update profile
router.put('/profile', async (req, res) => {
  try {
    const { name, phone } = req.body;
    if (name) req.user.name = name.trim();
    if (phone !== undefined) req.user.phone = phone;
    await req.user.save();

    await logActivity({
      user: req.user._id,
      action: 'account_update',
      details: `Profile updated by ${req.user.email}`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
    });

    return res.json({
      success: true,
      message: 'Profile updated',
      user: req.user.toSafeObject(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// Change passwords (only in real mode)
router.put('/passwords', async (req, res) => {
  try {
    if (isDecoyMode(req)) {
      return res.status(403).json({
        success: false,
        message: 'Password changes are not available in this vault session',
      });
    }

    const { currentPassword, newPassword, newDecoyPassword } = req.body;

    if (!currentPassword) {
      return res.status(400).json({ success: false, message: 'Current password is required' });
    }

    const valid = await req.user.comparePassword(currentPassword);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    if (newPassword) {
      if (newDecoyPassword && newPassword === newDecoyPassword) {
        return res.status(400).json({
          success: false,
          message: 'Real and decoy passwords must differ',
        });
      }
      const decoyCheck = newDecoyPassword || null;
      if (!decoyCheck) {
        const matchesDecoy = await req.user.compareDecoyPassword(newPassword);
        if (matchesDecoy) {
          return res.status(400).json({
            success: false,
            message: 'New password cannot match decoy password',
          });
        }
      }
      req.user.password = newPassword;
      await logActivity({
        user: req.user._id,
        action: 'password_change',
        details: `Real password changed by ${req.user.email}`,
        vaultType: 'real',
        ipAddress: getClientIp(req),
      });
    }

    if (newDecoyPassword) {
      if (newPassword && newPassword === newDecoyPassword) {
        return res.status(400).json({
          success: false,
          message: 'Real and decoy passwords must differ',
        });
      }
      const matchesReal = await req.user.comparePassword(newDecoyPassword);
      if (matchesReal && !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Decoy password cannot match real password',
        });
      }
      req.user.decoyPassword = newDecoyPassword;
      await logActivity({
        user: req.user._id,
        action: 'decoy_password_change',
        details: `Decoy password changed by ${req.user.email}`,
        vaultType: 'real',
        ipAddress: getClientIp(req),
      });
    }

    await req.user.save();

    return res.json({ success: true, message: 'Passwords updated successfully' });
  } catch (err) {
    console.error('Password change error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update passwords' });
  }
});

// List vault items (filtered by vault mode)
router.get('/vault', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const items = await VaultItem.find({
      user: req.user._id,
      isDecoy: decoy,
    }).sort({ createdAt: -1 });

    const mapped = items.map((item) => ({
      _id: item._id,
      title: item.title,
      description: item.description,
      content: item.content ? decrypt(item.content) : '',
      category: item.category,
      originalName: item.originalName,
      fileType: item.fileType,
      fileSize: item.fileSize,
      hasFile: Boolean(item.fileName),
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    return res.json({
      success: true,
      vaultMode: req.vaultMode,
      items: mapped,
      count: mapped.length,
    });
  } catch (err) {
    console.error('Vault list error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load vault' });
  }
});

// Create note / credential entry
router.post('/vault/note', async (req, res) => {
  try {
    const { title, description, content, category } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const decoy = isDecoyMode(req);
    const item = await VaultItem.create({
      user: req.user._id,
      title: title.trim(),
      description: description || '',
      content: content ? encrypt(content) : '',
      category: category || 'note',
      isDecoy: decoy,
    });

    await logActivity({
      user: req.user._id,
      action: 'create_note',
      details: `Created vault entry "${title}" in ${decoy ? 'decoy' : 'real'} vault`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
      metadata: { itemId: item._id, isDecoy: decoy },
    });

    return res.status(201).json({
      success: true,
      message: 'Vault entry created',
      item: {
        _id: item._id,
        title: item.title,
        description: item.description,
        content: content || '',
        category: item.category,
        hasFile: false,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      },
    });
  } catch (err) {
    console.error('Create note error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create entry' });
  }
});

// Upload file to vault
router.post('/vault/upload', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed',
      });
    }

    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }

      const { title, description, category } = req.body;
      const decoy = isDecoyMode(req);

      const item = await VaultItem.create({
        user: req.user._id,
        title: (title || req.file.originalname).trim(),
        description: description || '',
        content: '',
        category: category || 'document',
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
        isDecoy: decoy,
      });

      await logActivity({
        user: req.user._id,
        action: 'upload',
        details: `Uploaded "${req.file.originalname}" to ${decoy ? 'decoy' : 'real'} vault`,
        vaultType: req.vaultMode,
        ipAddress: getClientIp(req),
        metadata: { itemId: item._id, fileName: req.file.originalname, isDecoy: decoy },
      });

      return res.status(201).json({
        success: true,
        message: 'File uploaded successfully',
        item: {
          _id: item._id,
          title: item.title,
          description: item.description,
          category: item.category,
          originalName: item.originalName,
          fileType: item.fileType,
          fileSize: item.fileSize,
          hasFile: true,
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
        },
      });
    } catch (error) {
      console.error('Upload error:', error);
      return res.status(500).json({ success: false, message: 'Upload failed' });
    }
  });
});

// Get single item
router.get('/vault/:id', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const item = await VaultItem.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDecoy: decoy,
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    await logActivity({
      user: req.user._id,
      action: 'view_item',
      details: `Viewed vault item "${item.title}"`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
      metadata: { itemId: item._id },
    });

    return res.json({
      success: true,
      item: {
        _id: item._id,
        title: item.title,
        description: item.description,
        content: item.content ? decrypt(item.content) : '',
        category: item.category,
        originalName: item.originalName,
        fileType: item.fileType,
        fileSize: item.fileSize,
        hasFile: Boolean(item.fileName),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to fetch item' });
  }
});

// Update item
router.put('/vault/:id', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const item = await VaultItem.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDecoy: decoy,
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    const { title, description, content, category } = req.body;
    if (title) item.title = title.trim();
    if (description !== undefined) item.description = description;
    if (content !== undefined) item.content = content ? encrypt(content) : '';
    if (category) item.category = category;
    await item.save();

    await logActivity({
      user: req.user._id,
      action: 'update_item',
      details: `Updated vault item "${item.title}"`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
      metadata: { itemId: item._id },
    });

    return res.json({
      success: true,
      message: 'Item updated',
      item: {
        _id: item._id,
        title: item.title,
        description: item.description,
        content: content !== undefined ? content : decrypt(item.content),
        category: item.category,
        originalName: item.originalName,
        fileType: item.fileType,
        fileSize: item.fileSize,
        hasFile: Boolean(item.fileName),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to update item' });
  }
});

// Delete item
router.delete('/vault/:id', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const item = await VaultItem.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDecoy: decoy,
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    if (item.fileName) {
      const filePath = path.join(__dirname, '..', config.UPLOAD_DIR, item.fileName);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    const title = item.title;
    await item.deleteOne();

    await logActivity({
      user: req.user._id,
      action: 'delete_item',
      details: `Deleted vault item "${title}" from ${decoy ? 'decoy' : 'real'} vault`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
    });

    return res.json({ success: true, message: 'Item deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to delete item' });
  }
});

// Download file
router.get('/vault/:id/download', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const item = await VaultItem.findOne({
      _id: req.params.id,
      user: req.user._id,
      isDecoy: decoy,
    });

    if (!item || !item.fileName) {
      return res.status(404).json({ success: false, message: 'File not found' });
    }

    const filePath = path.join(__dirname, '..', config.UPLOAD_DIR, item.fileName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File missing on server' });
    }

    await logActivity({
      user: req.user._id,
      action: 'download',
      details: `Downloaded "${item.originalName}"`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
      metadata: { itemId: item._id },
    });

    return res.download(filePath, item.originalName);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Download failed' });
  }
});

// Logout (log activity)
router.post('/logout', async (req, res) => {
  try {
    await logActivity({
      user: req.user._id,
      action: 'logout',
      details: `User ${req.user.email} logged out`,
      vaultType: req.vaultMode,
      ipAddress: getClientIp(req),
    });
    return res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    return res.json({ success: true, message: 'Logged out' });
  }
});

// Dashboard stats for user
router.get('/dashboard', async (req, res) => {
  try {
    const decoy = isDecoyMode(req);
    const items = await VaultItem.find({ user: req.user._id, isDecoy: decoy });
    const totalSize = items.reduce((sum, i) => sum + (i.fileSize || 0), 0);
    const byCategory = items.reduce((acc, i) => {
      acc[i.category] = (acc[i.category] || 0) + 1;
      return acc;
    }, {});

    return res.json({
      success: true,
      vaultMode: req.vaultMode,
      stats: {
        totalItems: items.length,
        totalSize,
        byCategory,
        lastLogin: req.user.lastLogin,
      },
      user: req.user.toSafeObject(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load dashboard' });
  }
});

module.exports = router;
