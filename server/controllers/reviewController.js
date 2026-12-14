const mongoose = require('mongoose');
const Review = require('../models/Review');
const { cleanString } = require('../utils/sanitize');

exports.getApprovedReviews = async (req, res, next) => {
  try {
    const filter = { status: 'Approved' };
    if (req.query.productId) {
      filter.product = req.query.productId;
    }
    const reviews = await Review.find(filter)
      .populate('product', 'name slug')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};

exports.submitReview = async (req, res, next) => {
  try {
    const rating = parseInt(req.body.rating, 10);
    const title = cleanString(req.body.title || '', { maxLength: 120, allowNewlines: false });
    const comment = cleanString(req.body.comment || '', { maxLength: 1000 });
    const rawProdId = req.body.productId ? String(req.body.productId).trim() : '';
    if (rawProdId && !mongoose.Types.ObjectId.isValid(rawProdId)) {
      return res.status(400).json({ message: 'Invalid product identifier.' });
    }
    const product = rawProdId || null;

    if (Number.isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Please provide a rating from 1 to 5.' });
    }
    if (!comment || comment.length < 5) {
      return res.status(400).json({ message: 'Please write a short review comment.' });
    }

    const review = await Review.create({
      user: req.user._id,
      product,
      customerName: req.user.name,
      rating,
      title,
      comment,
      status: 'Pending',
    });

    res.status(201).json({
      review,
      message: 'Thank you! Your review has been submitted for store moderation.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getAdminReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('product', 'name slug')
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
};

exports.moderateReview = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid review status.' });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    res.json({ review, message: `Review marked as ${status}.` });
  } catch (err) {
    next(err);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    res.json({ message: 'Review deleted.' });
  } catch (err) {
    next(err);
  }
};
