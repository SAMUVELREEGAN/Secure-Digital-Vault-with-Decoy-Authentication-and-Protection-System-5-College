const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    decoyPassword: {
      type: String,
      required: true,
    },
    recoveryQuestion: {
      type: String,
      required: true,
    },
    recoveryAnswer: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    lastLoginType: {
      type: String,
      enum: ['real', 'decoy', null],
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  if (this.isModified('decoyPassword')) {
    this.decoyPassword = await bcrypt.hash(this.decoyPassword, 10);
  }
  if (this.isModified('recoveryAnswer')) {
    this.recoveryAnswer = await bcrypt.hash(
      this.recoveryAnswer.toLowerCase().trim(),
      10
    );
  }
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.compareDecoyPassword = async function (candidate) {
  return bcrypt.compare(candidate, this.decoyPassword);
};

userSchema.methods.compareRecoveryAnswer = async function (candidate) {
  return bcrypt.compare(candidate.toLowerCase().trim(), this.recoveryAnswer);
};

userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    isActive: this.isActive,
    recoveryQuestion: this.recoveryQuestion,
    lastLogin: this.lastLogin,
    lastLoginType: this.lastLoginType,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
