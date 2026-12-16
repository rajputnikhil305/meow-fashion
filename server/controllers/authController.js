const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { cleanString } = require('../utils/sanitize');
const { sendEmail, verifySmtpConnection } = require('../utils/emailService');
const { createResetSession, readResetSession } = require('../utils/resetSession');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  isActive: user.isActive,
  addresses: user.addresses || [],
  createdAt: user.createdAt,
});

const MAX_FAILED_LOGINS = 5;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isStrongAdminPassword = (pw) => {
  if (typeof pw !== 'string' || pw.length < 12 || pw.length > 128) return false;
  return (
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /[0-9]/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
};

const applyFailedLoginAttempt = async (user) => {
  const nextAttempts = (user.failedLoginAttempts || 0) + 1;
  user.failedLoginAttempts = nextAttempts;
  if (nextAttempts >= MAX_FAILED_LOGINS) {
    user.lockUntil = new Date(Date.now() + LOGIN_LOCK_MS);
    user.failedLoginAttempts = 0;
  }
  await user.save({ validateBeforeSave: false });
};

const clearFailedLoginState = async (user) => {
  if ((user.failedLoginAttempts || 0) > 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save({ validateBeforeSave: false });
  }
};

exports.register = async (req, res, next) => {
  try {
    const name = cleanString(req.body.name, { maxLength: 100, allowNewlines: false });
    const email = cleanString(req.body.email, { maxLength: 120, allowNewlines: false }).toLowerCase();
    const phone = cleanString(req.body.phone || '', { maxLength: 20, allowNewlines: false });
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Full name, email, and password are required.' });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Password must be between 8 and 128 characters long.' });
    }
    if (req.body.confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const existing = await User.findOne({ email, role: 'customer' });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    // Explicitly set role to 'customer'; never accept role from request body
    const user = await User.create({
      name,
      email,
      phone,
      password,
      role: 'customer',
    });

    const token = generateToken(user._id, user.role);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = cleanString(req.body.email, { maxLength: 120, allowNewlines: false }).toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email, role: 'customer' }).select(
      '+password +tokenVersion +failedLoginAttempts +lockUntil'
    );
    if (user && user.lockUntil && user.lockUntil > new Date()) {
      return res.status(429).json({
        message: 'Too many failed sign-in attempts. Please wait 15 minutes before trying again.',
      });
    }

    if (!user || !(await user.matchPassword(password))) {
      if (user) {
        await applyFailedLoginAttempt(user);
      }
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated.' });
    }

    await clearFailedLoginState(user);
    const token = generateToken(user._id, user.role, user.tokenVersion);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

const timingSafeEqualString = (a, b) => {
  const hashA = crypto.createHash('sha256').update(String(a || '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

exports.adminLogin = async (req, res, next) => {
  try {
    const email = cleanString(req.body.email, { maxLength: 120, allowNewlines: false }).toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envPassword = String(process.env.ADMIN_PASSWORD || '');
    const hasEnvAdmin = Boolean(
      envEmail && envPassword && envPassword !== 'ChangeThisStrongPassword123!'
    );

    const dbConnected = mongoose.connection.readyState === 1;
    let rotatedAdminExists = false;
    if (dbConnected) {
      rotatedAdminExists = Boolean(
        await User.findOne({ role: 'admin', adminCredentialsRotated: true }).select('_id')
      );
    }

    if (!rotatedAdminExists && hasEnvAdmin && timingSafeEqualString(email, envEmail)) {
      if (!timingSafeEqualString(password, envPassword)) {
        if (dbConnected) {
          const existing = await User.findOne({ email: envEmail, role: 'admin' }).select(
            '+failedLoginAttempts +lockUntil'
          );
          if (existing && existing.lockUntil && existing.lockUntil > new Date()) {
            return res.status(429).json({
              message: 'Too many failed administrator attempts. Please wait 15 minutes before trying again.',
            });
          }
          if (existing) {
            await applyFailedLoginAttempt(existing);
          }
        }
        return res.status(401).json({ message: 'Invalid administrator credentials.' });
      }

      if (dbConnected) {
        await User.ensureRoleScopedEmailIndex();
        let adminUser = await User.findOne({ email: envEmail, role: 'admin' }).select(
          '+tokenVersion +failedLoginAttempts +lockUntil'
        );
        if (adminUser && adminUser.lockUntil && adminUser.lockUntil > new Date()) {
          return res.status(429).json({
            message: 'Too many failed administrator attempts. Please wait 15 minutes before trying again.',
          });
        }
        if (!adminUser) {
          adminUser = await User.create({
            name: (process.env.ADMIN_NAME || 'Store Owner').trim(),
            email: envEmail,
            phone: (process.env.ADMIN_PHONE || '').trim(),
            password: envPassword,
            role: 'admin',
            isActive: true,
          });
        } else {
          if (!adminUser.isActive) {
            adminUser.isActive = true;
            await adminUser.save({ validateBeforeSave: false });
          }
          await clearFailedLoginState(adminUser);
        }

        const token = generateToken(adminUser._id, 'admin', adminUser.tokenVersion, envEmail);
        return res.json({
          token,
          user: sanitizeUser(adminUser),
        });
      }

      const token = generateToken(null, 'admin', 0, envEmail);
      return res.json({
        token,
        user: {
          _id: 'env-admin',
          name: (process.env.ADMIN_NAME || 'Store Owner').trim(),
          email: envEmail,
          role: 'admin',
          isActive: true,
        },
      });
    }

    if (!dbConnected && User.findOne === mongoose.Model.findOne) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    const user = await User.findOne({ email, role: 'admin' }).select(
      '+password +tokenVersion +failedLoginAttempts +lockUntil'
    );
    if (user && user.lockUntil && user.lockUntil > new Date()) {
      return res.status(429).json({
        message: 'Too many failed administrator attempts. Please wait 15 minutes before trying again.',
      });
    }

    if (!user || user.role !== 'admin' || !(await user.matchPassword(password))) {
      if (user && user.role === 'admin') {
        await applyFailedLoginAttempt(user);
      }
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Administrator account is inactive.' });
    }

    await clearFailedLoginState(user);
    const token = generateToken(user._id, user.role, user.tokenVersion, user.email);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const name = cleanString(req.body.name, { maxLength: 100, allowNewlines: false });
    const phone = cleanString(req.body.phone || '', { maxLength: 20, allowNewlines: false });

    if (!name) {
      return res.status(400).json({ message: 'Name is required.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone },
      { new: true, runValidators: true }
    );

    res.json({ user: sanitizeUser(user), message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ message: 'New password must be between 8 and 128 characters long.' });
    }

    const user = await User.findById(req.user._id).select('+password +tokenVersion');
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    const token = generateToken(user._id, user.role, user.tokenVersion);
    res.json({ token, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

const resolveResetEmail = (body = {}) => {
  if (body.resetSession) {
    const fromSession = readResetSession(body.resetSession);
    if (fromSession) return fromSession;
  }
  return cleanString(body.email || '', { maxLength: 120, allowNewlines: false }).toLowerCase();
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = resolveResetEmail(req.body);
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid registered email address.' });
    }

    // Verify SMTP readiness BEFORE querying User so response codes cannot enumerate emails
    const smtpStatus = await verifySmtpConnection();
    if (!smtpStatus.ok) {
      console.error(
        `[Auth] Password reset email service unavailable (${smtpStatus.code || 'UNKNOWN'}${smtpStatus.responseCode ? ` ${smtpStatus.responseCode}` : ''}).`
      );
      return res.status(503).json({
        message: 'Verification email service is currently unavailable. Please try again later.',
      });
    }

    const uniformMessage =
      'If an account exists for those details, a 6-digit verification OTP has been sent to your registered inbox.';
    const resetSession = createResetSession(email);

    const user = await User.findOne({ email, role: 'customer' }).select(
      '+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts'
    );
    // Always return uniform response to prevent user enumeration and never leak email/OTP
    if (!user || !user.isActive) {
      return res.json({ message: uniformMessage, resetSession });
    }

    const otp = user.createPasswordResetOtp();
    await user.save({ validateBeforeSave: false });

    try {
      const delivery = await sendEmail({
        to: user.email,
        subject: 'Your 6-Digit Password Reset OTP - THE MEOW FASHION',
        text: `Your THE MEOW FASHION password reset OTP is ${otp}. This code expires in 10 minutes and can be used only once. If you did not request this, please ignore this email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #F8F3EA; color: #292929; border-radius: 8px;">
            <h2 style="margin: 0 0 12px; font-size: 20px;">THE MEOW FASHION</h2>
            <p style="margin: 0 0 16px; font-size: 14px;">Use the 6-digit verification code below to reset your account password:</p>
            <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; background: #FFFFFF; border: 1px solid #E9DED0; text-align: center; border-radius: 6px;">
              ${otp}
            </div>
            <p style="margin: 16px 0 0; font-size: 12px; color: #555;">This OTP expires in 10 minutes. Never share this code with anyone.</p>
          </div>
        `,
      });
      if (!delivery?.sent) {
        throw new Error('SMTP delivery did not complete.');
      }
    } catch (emailErr) {
      // Clear OTP if email delivery fails so stale un-delivered OTP cannot remain active
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      console.error('[Auth] OTP email dispatch failed:', emailErr.code || emailErr.message);
      return res.status(503).json({
        message: 'Could not deliver verification email right now. Please try again shortly.',
      });
    }

    res.json({ message: uniformMessage, resetSession });
  } catch (err) {
    next(err);
  }
};

exports.verifyResetOtp = async (req, res, next) => {
  try {
    const email = resolveResetEmail(req.body);
    const otp = cleanString(req.body.otp || '', { maxLength: 10, allowNewlines: false });

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'Valid session and 6-digit numeric OTP are required.' });
    }

    const user = await User.findOne({ email, role: 'customer' }).select(
      '+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts'
    );

    if (!user || !user.passwordResetOtpHash || !user.passwordResetOtpExpires) {
      return res.status(400).json({ message: 'Invalid or expired OTP. Please request a new code.' });
    }

    if (user.passwordResetOtpExpires <= new Date() || (user.passwordResetOtpAttempts || 0) >= 5) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'OTP expired or too many failed attempts. Please request a new OTP.' });
    }

    const valid = user.verifyPasswordResetOtp(otp);
    if (!valid) {
      user.passwordResetOtpAttempts = (user.passwordResetOtpAttempts || 0) + 1;
      if (user.passwordResetOtpAttempts >= 5) {
        user.passwordResetOtpHash = undefined;
        user.passwordResetOtpExpires = undefined;
      }
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'Invalid OTP. Please check your email and try again.' });
    }

    res.json({ valid: true, message: 'OTP verified. Please set your new password.' });
  } catch (err) {
    next(err);
  }
};

exports.resetPasswordWithOtp = async (req, res, next) => {
  try {
    const email = resolveResetEmail(req.body);
    const otp = cleanString(req.body.otp || '', { maxLength: 10, allowNewlines: false });
    const password = String(req.body.password || '');
    const confirmPassword = req.body.confirmPassword;

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: 'Valid session and 6-digit OTP are required.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'New password must be between 8 and 128 characters long.' });
    }
    if (confirmPassword !== undefined && password !== String(confirmPassword)) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const user = await User.findOne({ email, role: 'customer' }).select(
      '+password +tokenVersion +passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts'
    );

    if (!user || !user.passwordResetOtpHash || !user.passwordResetOtpExpires) {
      return res.status(400).json({ message: 'Invalid or expired OTP. Please request a new code.' });
    }

    if (user.passwordResetOtpExpires <= new Date() || (user.passwordResetOtpAttempts || 0) >= 5) {
      user.passwordResetOtpHash = undefined;
      user.passwordResetOtpExpires = undefined;
      user.passwordResetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'OTP expired or too many failed attempts. Please request a new OTP.' });
    }

    if (!user.verifyPasswordResetOtp(otp)) {
      user.passwordResetOtpAttempts = (user.passwordResetOtpAttempts || 0) + 1;
      if (user.passwordResetOtpAttempts >= 5) {
        user.passwordResetOtpHash = undefined;
        user.passwordResetOtpExpires = undefined;
      }
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ message: 'Invalid OTP. Please verify and try again.' });
    }

    user.password = password;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.passwordResetOtpHash = undefined;
    user.passwordResetOtpExpires = undefined;
    user.passwordResetOtpAttempts = 0;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now sign in with your new password.' });
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const rawToken = String(req.params.token || '').trim();
    const password = String(req.body.password || '');

    if (!/^[a-f0-9]{64}$/i.test(rawToken) || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Valid token and password (min 8 characters) are required.' });
    }

    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+password +tokenVersion');

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    user.password = password;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    res.json({ message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    next(err);
  }
};

exports.addAddress = async (req, res, next) => {
  try {
    const address = {
      label: cleanString(req.body.label || 'Home', { maxLength: 40, allowNewlines: false }),
      fullName: cleanString(req.body.fullName, { maxLength: 100, allowNewlines: false }),
      phone: cleanString(req.body.phone, { maxLength: 20, allowNewlines: false }),
      houseFlat: cleanString(req.body.houseFlat || '', { maxLength: 120, allowNewlines: false }),
      street: cleanString(req.body.street, { maxLength: 250, allowNewlines: false }),
      city: cleanString(req.body.city, { maxLength: 100, allowNewlines: false }),
      state: cleanString(req.body.state, { maxLength: 100, allowNewlines: false }),
      postalCode: cleanString(req.body.postalCode, { maxLength: 20, allowNewlines: false }),
      country: cleanString(req.body.country || 'India', { maxLength: 80, allowNewlines: false }),
      isDefault: Boolean(req.body.isDefault),
    };

    if (!address.fullName || !address.phone || !address.street || !address.city || !address.state || !address.postalCode) {
      return res.status(400).json({ message: 'All shipping address fields are required.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    // Prevent exact duplicate address entries when auto-saving from checkout
    const duplicate = user.addresses.find(
      (a) =>
        (a.houseFlat || '').toLowerCase() === address.houseFlat.toLowerCase() &&
        (a.street || '').toLowerCase() === address.street.toLowerCase() &&
        (a.postalCode || '').toLowerCase() === address.postalCode.toLowerCase() &&
        (a.phone || '').toLowerCase() === address.phone.toLowerCase()
    );
    if (duplicate) {
      if (address.isDefault) {
        user.addresses.forEach((a) => {
          a.isDefault = String(a._id) === String(duplicate._id);
        });
        await user.save();
      }
      return res.status(200).json({ addresses: user.addresses, message: 'Address already saved.' });
    }

    if (address.isDefault || user.addresses.length === 0) {
      user.addresses.forEach((a) => {
        a.isDefault = false;
      });
      address.isDefault = true;
    }

    user.addresses.push(address);
    await user.save();

    res.status(201).json({ addresses: user.addresses, message: 'Address saved.' });
  } catch (err) {
    next(err);
  }
};

exports.setDefaultAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'Account not found.' });
    }
    const target = user.addresses.find((a) => String(a._id) === req.params.addressId);
    if (!target) {
      return res.status(404).json({ message: 'Saved address not found.' });
    }
    user.addresses.forEach((a) => {
      a.isDefault = String(a._id) === String(req.params.addressId);
    });
    await user.save();
    res.json({ addresses: user.addresses, message: 'Default address updated.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteAddress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter((a) => String(a._id) !== req.params.addressId);
    if (user.addresses.length > 0 && !user.addresses.some((a) => a.isDefault)) {
      user.addresses[0].isDefault = true;
    }
    await user.save();
    res.json({ addresses: user.addresses, message: 'Address removed.' });
  } catch (err) {
    next(err);
  }
};

exports.updateAdminCredentials = async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newEmailRaw = req.body.newEmail !== undefined
      ? cleanString(req.body.newEmail, { maxLength: 120, allowNewlines: false }).toLowerCase()
      : '';
    const newPassword = req.body.newPassword !== undefined ? String(req.body.newPassword || '') : '';
    const confirmPassword = req.body.confirmPassword;

    if (!currentPassword) {
      return res.status(400).json({ message: 'Current admin password is required to verify this change.' });
    }

    if (typeof User.ensureRoleScopedEmailIndex === 'function') {
      await User.ensureRoleScopedEmailIndex();
    }

    let admin = null;
    if (req.user._id === 'env-admin') {
      const envPassword = String(process.env.ADMIN_PASSWORD || '');
      if (!envPassword || !timingSafeEqualString(currentPassword, envPassword)) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }
      admin = await User.findOne({ email: req.user.email, role: 'admin' }).select('+password +tokenVersion');
      if (!admin) {
        admin = new User({
          name: (process.env.ADMIN_NAME || 'Store Owner').trim(),
          email: req.user.email,
          phone: (process.env.ADMIN_PHONE || '').trim(),
          password: currentPassword,
          role: 'admin',
          isActive: true,
        });
      }
    } else {
      admin = await User.findById(req.user._id).select('+password +tokenVersion');
      if (!admin || admin.role !== 'admin') {
        return res.status(403).json({ message: 'Administrator account required.' });
      }
      if (!(await admin.matchPassword(currentPassword))) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }
    }

    const emailChanged = Boolean(newEmailRaw && newEmailRaw !== admin.email);
    const passwordChanged = Boolean(newPassword);

    if (!emailChanged && !passwordChanged) {
      return res.status(400).json({ message: 'Provide a new admin email or a new password to update.' });
    }

    if (emailChanged) {
      if (!EMAIL_REGEX.test(newEmailRaw)) {
        return res.status(400).json({ message: 'Please provide a valid email address.' });
      }
      const existingAdmin = await User.findOne({
        email: newEmailRaw,
        role: 'admin',
        _id: { $ne: admin._id },
      });
      if (existingAdmin) {
        return res.status(409).json({ message: 'Another admin account already uses this email.' });
      }
      admin.email = newEmailRaw;
    }

    if (passwordChanged) {
      if (confirmPassword !== undefined && newPassword !== String(confirmPassword)) {
        return res.status(400).json({ message: 'New password and confirmation do not match.' });
      }
      if (!isStrongAdminPassword(newPassword)) {
        return res.status(400).json({
          message:
            'Admin password must be 12–128 characters and include uppercase, lowercase, a number, and a special character.',
        });
      }
      admin.password = newPassword;
    }

    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    admin.adminCredentialsRotated = true;
    admin.failedLoginAttempts = 0;
    admin.lockUntil = undefined;
    await admin.save();

    const token = generateToken(admin._id, admin.role, admin.tokenVersion, admin.email);
    res.json({
      token,
      user: sanitizeUser(admin),
      message: 'Admin credentials updated. All previous admin sessions have been signed out.',
    });
  } catch (err) {
    next(err);
  }
};

exports.revokeAdminSessions = async (req, res, next) => {
  try {
    const admin =
      req.user._id === 'env-admin'
        ? await User.findOne({ email: req.user.email, role: 'admin' }).select('+tokenVersion')
        : await User.findById(req.user._id).select('+tokenVersion');

    if (!admin || admin.role !== 'admin') {
      return res.status(403).json({ message: 'Administrator account required.' });
    }

    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    await admin.save({ validateBeforeSave: false });

    const token = generateToken(admin._id, admin.role, admin.tokenVersion, admin.email);
    res.json({
      token,
      user: sanitizeUser(admin),
      message: 'All other admin sessions have been revoked.',
    });
  } catch (err) {
    next(err);
  }
};

exports._testHelpers = {
  isStrongAdminPassword,
  MAX_FAILED_LOGINS,
  LOGIN_LOCK_MS,
};
