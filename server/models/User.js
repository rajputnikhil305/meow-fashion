const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Home', maxlength: 40 },
    fullName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    houseFlat: { type: String, trim: true, default: '', maxlength: 120 },
    street: { type: String, required: true, trim: true, maxlength: 250 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    state: { type: String, required: true, trim: true, maxlength: 100 },
    postalCode: { type: String, required: true, trim: true, maxlength: 20 },
    country: { type: String, trim: true, default: 'India', maxlength: 80 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      default: '',
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    addresses: [addressSchema],
    passwordChangedAt: Date,
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    passwordResetOtpHash: {
      type: String,
      select: false,
    },
    passwordResetOtpExpires: {
      type: Date,
      select: false,
    },
    passwordResetOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    lockUntil: {
      type: Date,
      select: false,
    },
    adminCredentialsRotated: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  { timestamps: true }
);

// Enforce unique email per role so storefront customers cannot create duplicate accounts,
// while the store owner can independently use any email (including their own) for Admin Security.
userSchema.index({ email: 1, role: 1 }, { unique: true });
userSchema.index({ role: 1 });

userSchema.statics.ensureRoleScopedEmailIndex = async function ensureRoleScopedEmailIndex() {
  if (mongoose.connection.readyState !== 1) return;
  try {
    const indexes = await this.collection.indexes();
    for (const idx of indexes) {
      if (idx.unique && idx.key && idx.key.email === 1 && !idx.key.role) {
        await this.collection.dropIndex(idx.name);
      }
    }
    await this.collection.createIndex({ email: 1, role: 1 }, { unique: true });
  } catch {
    // Ignore if collection does not exist yet or index sync is already clean
  }
};

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  if (!this.isNew) {
    this.passwordChangedAt = new Date(Date.now() - 1000);
  }
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.changedPasswordAfter = function (jwtTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return jwtTimestamp < changedTimestamp;
  }
  return false;
};

userSchema.methods.createPasswordResetToken = function () {
  const rawToken = crypto.randomBytes(32).toString('hex');
  this.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return rawToken;
};

const computeOtpHmac = (email, otp) => {
  const secret = process.env.JWT_SECRET || 'meow-fashion-otp-hmac-fallback';
  return crypto
    .createHmac('sha256', secret)
    .update(`${String(email).toLowerCase()}:${String(otp).trim()}`)
    .digest('hex');
};

userSchema.methods.createPasswordResetOtp = function () {
  const otp = String(crypto.randomInt(100000, 1000000));
  this.passwordResetOtpHash = computeOtpHmac(this.email, otp);
  this.passwordResetOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  this.passwordResetOtpAttempts = 0;
  return otp;
};

userSchema.methods.verifyPasswordResetOtp = function (candidateOtp) {
  if (!this.passwordResetOtpHash || !this.passwordResetOtpExpires) return false;
  if (this.passwordResetOtpExpires <= new Date()) return false;
  if ((this.passwordResetOtpAttempts || 0) >= 5) return false;
  const candidate = String(candidateOtp || '').trim();
  if (!/^\d{6}$/.test(candidate)) return false;

  const expectedHex = computeOtpHmac(this.email, candidate);
  const storedBuf = Buffer.from(this.passwordResetOtpHash, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (storedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(storedBuf, expectedBuf);
};

module.exports = mongoose.model('User', userSchema);
