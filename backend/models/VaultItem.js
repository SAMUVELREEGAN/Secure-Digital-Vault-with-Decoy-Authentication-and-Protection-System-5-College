const mongoose = require('mongoose');

const vaultItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    content: {
      type: String,
      default: '',
    },
    fileName: {
      type: String,
      default: null,
    },
    originalName: {
      type: String,
      default: null,
    },
    fileType: {
      type: String,
      default: null,
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    isDecoy: {
      type: Boolean,
      default: false,
      index: true,
    },
    category: {
      type: String,
      enum: ['document', 'note', 'credential', 'other'],
      default: 'document',
    },
  },
  { timestamps: true }
);

vaultItemSchema.index({ user: 1, isDecoy: 1 });

module.exports = mongoose.model('VaultItem', vaultItemSchema);
