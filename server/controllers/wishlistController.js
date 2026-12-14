const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');

exports.getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products',
      match: { isActive: true, isDraft: false },
      populate: { path: 'category', select: 'name slug' },
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    const products = (wishlist.products || []).filter(Boolean);
    res.json({ products });
  } catch (err) {
    next(err);
  }
};

exports.toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const product = await Product.findOne({ _id: productId, isActive: true, isDraft: false });
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user._id, products: [] });
    }

    const exists = wishlist.products.some((id) => String(id) === String(productId));
    if (exists) {
      wishlist.products = wishlist.products.filter((id) => String(id) !== String(productId));
    } else {
      wishlist.products.push(product._id);
    }

    await wishlist.save();
    await wishlist.populate({
      path: 'products',
      match: { isActive: true, isDraft: false },
      populate: { path: 'category', select: 'name slug' },
    });

    res.json({
      products: (wishlist.products || []).filter(Boolean),
      added: !exists,
      message: !exists ? 'Saved to wishlist.' : 'Removed from wishlist.',
    });
  } catch (err) {
    next(err);
  }
};
