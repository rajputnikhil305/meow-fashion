const Coupon = require('../models/Coupon');
const { cleanString } = require('../utils/sanitize');

const parseExpiryDate = (rawVal) => {
  if (!rawVal) return null;
  const str = String(rawVal).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return new Date(`${str}T23:59:59.999Z`);
  }
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
};

exports.getActiveCoupons = async (req, res, next) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      expiresAt: { $gte: now },
    })
      .select('code description discountType discountValue minOrderAmount maxDiscount expiresAt usageLimit usedCount')
      .sort({ createdAt: -1 })
      .lean();

    const available = coupons
      .filter((c) => c.usageLimit === null || c.usageLimit === undefined || c.usedCount < c.usageLimit)
      .map(({ usageLimit, usedCount, ...pub }) => pub);

    res.json({ coupons: available });
  } catch (err) {
    next(err);
  }
};

exports.validateCoupon = async (req, res, next) => {
  try {
    const code = cleanString(req.body.code || '', { maxLength: 30, allowNewlines: false }).toUpperCase();
    const subtotal = Number(req.body.subtotal || 0);

    if (!code) {
      return res.status(400).json({ message: 'Please enter a coupon code.' });
    }

    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon) {
      return res.status(404).json({ message: 'Invalid or inactive coupon code.' });
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ message: 'This coupon has expired.' });
    }

    if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ message: 'This coupon has reached its maximum usage limit.' });
    }

    if (subtotal < (coupon.minOrderAmount || 0)) {
      return res.status(400).json({
        message: `Minimum order of ₹${coupon.minOrderAmount} required for this coupon.`,
      });
    }

    let discount = 0;
    if (coupon.discountType === 'percentage') {
      discount = (subtotal * coupon.discountValue) / 100;
      if (coupon.maxDiscount && coupon.maxDiscount > 0) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else {
      discount = coupon.discountValue;
    }
    discount = Math.min(Math.round(discount * 100) / 100, subtotal);

    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: discount,
      message: `Coupon ${coupon.code} applied! You save ₹${discount}.`,
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminCoupons = async (req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
};

exports.createCoupon = async (req, res, next) => {
  try {
    const code = cleanString(req.body.code, { maxLength: 30, allowNewlines: false }).toUpperCase();
    const description = cleanString(req.body.description || '', { maxLength: 200 });
    const discountType = req.body.discountType === 'fixed' ? 'fixed' : 'percentage';
    const discountValue = Number(req.body.discountValue);
    const minOrderAmount = Math.max(0, Number(req.body.minOrderAmount || 0));
    const maxDiscount = Math.max(0, Number(req.body.maxDiscount || 0));
    const expiresAt = parseExpiryDate(req.body.expiresAt);
    const usageLimit = req.body.usageLimit ? Math.max(1, parseInt(req.body.usageLimit, 10)) : null;
    const isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : true;

    if (!code || !Number.isFinite(discountValue) || discountValue < 1 || !expiresAt) {
      return res.status(400).json({ message: 'Valid code, discount value, and expiration date are required.' });
    }
    if (discountType === 'percentage' && (discountValue < 1 || discountValue > 90)) {
      return res.status(400).json({ message: 'Percentage discount must be between 1% and 90%.' });
    }

    const coupon = await Coupon.create({
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      expiresAt,
      usageLimit,
      isActive,
    });

    res.status(201).json({ coupon, message: 'Coupon created successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.updateCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found.' });
    }

    if (req.body.code !== undefined) {
      coupon.code = cleanString(req.body.code, { maxLength: 30, allowNewlines: false }).toUpperCase();
    }
    if (req.body.description !== undefined) {
      coupon.description = cleanString(req.body.description, { maxLength: 200 });
    }
    if (req.body.discountType !== undefined) {
      coupon.discountType = req.body.discountType === 'fixed' ? 'fixed' : 'percentage';
    }
    if (req.body.discountValue !== undefined) {
      coupon.discountValue = Number(req.body.discountValue);
    }
    if (req.body.minOrderAmount !== undefined) {
      coupon.minOrderAmount = Math.max(0, Number(req.body.minOrderAmount));
    }
    if (req.body.maxDiscount !== undefined) {
      coupon.maxDiscount = Math.max(0, Number(req.body.maxDiscount));
    }
    if (req.body.expiresAt !== undefined) {
      const parsedExpiry = parseExpiryDate(req.body.expiresAt);
      if (!parsedExpiry) {
        return res.status(400).json({ message: 'Please provide a valid expiration date.' });
      }
      coupon.expiresAt = parsedExpiry;
    }
    if (req.body.usageLimit !== undefined) {
      coupon.usageLimit = req.body.usageLimit ? Math.max(1, parseInt(req.body.usageLimit, 10)) : null;
    }
    if (req.body.isActive !== undefined) {
      coupon.isActive = Boolean(req.body.isActive);
    }

    await coupon.save();
    res.json({ coupon, message: 'Coupon updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found.' });
    }
    res.json({ message: 'Coupon deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
