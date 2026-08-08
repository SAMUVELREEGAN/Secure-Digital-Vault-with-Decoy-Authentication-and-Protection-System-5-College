const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'register',
        'login_real',
        'login_decoy',
        'login_failed',
        'logout',
        'upload',
        'create_note',
        'update_item',
        'delete_item',
        'view_item',
        'download',
        'password_change',
        'decoy_password_change',
        'recovery_attempt',
        'recovery_success',
        'account_update',
        'admin_login',
        'admin_logout',
        'user_status_change',
        'admin_created',
      ],
    },
    details: {
      type: String,
      default: '',
    },
    vaultType: {
      type: String,
      enum: ['real', 'decoy', 'none'],
      default: 'none',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ action: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
