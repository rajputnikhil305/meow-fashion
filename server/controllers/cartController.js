const Cart = require('../models/Cart');
const Product = require('../models/Product');
const StoreSettings = require('../models/StoreSettings');

const getAvailableStock = (product) =>
  Math.max(0, (product?.stock || 0) - (product?.reservedStock || 0));

const formatCartResponse = async (cartDoc) => {
  await cartDoc.populate({
    path: 'items.product',
    select: 'name slug sku images sellingPrice originalPrice originalPriceVerified discountPercent stock reservedStock sizes condition isActive isDraft category',
    populate: { path: 'category', select: 'name slug' },
  });

  const validItems = cartDoc.items.filter(
    (item) => item.product && item.product.isActive && !item.product.isDraft
  );
  if (validItems.length !== cartDoc.items.length) {
    cartDoc.items = validItems;
    await cartDoc.save();
  }

  let subtotal = 0;
  const items = validItems.map((item) => {
    const avail = getAvailableStock(item.product);
    const clampedQty = Math.min(item.quantity, Math.max(1, avail));
    const lineTotal = avail > 0 ? item.product.sellingPrice * clampedQty : 0;
    subtotal += lineTotal;
    return {
      _id: item._id,
      product: item.product,
      size: item.size,
      quantity: item.quantity,
      availableStock: avail,
      lineTotal,
    };
  });

  const settings = await StoreSettings.getSingleton();
  const baseShipping = Number(settings.shippingCharge ?? 31);
  const freeThreshold = Number(settings.freeShippingThreshold ?? 999);
  const shippingCharge = subtotal === 0 || subtotal >= freeThreshold ? 0 : baseShipping;

  return {
    items,
    subtotal: Math.round(subtotal * 100) / 100,
    shippingCharge,
    freeShippingThreshold: freeThreshold,
    totalAmount: Math.round((subtotal + shippingCharge) * 100) / 100,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

exports.getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    const data = await formatCartResponse(cart);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.addToCart = async (req, res, next) => {
  try {
    const { productId, size = '', quantity = 1 } = req.body;
    const qty = parseInt(quantity, 10);
    if (!productId || Number.isNaN(qty) || qty < 1 || qty > 20) {
      return res.status(400).json({ message: 'Valid product and quantity (1–20) are required.' });
    }

    const product = await Product.findOne({ _id: productId, isActive: true, isDraft: false });
    if (!product) {
      return res.status(404).json({ message: 'Product not found or unavailable.' });
    }
    const avail = getAvailableStock(product);
    if (avail <= 0) {
      return res.status(400).json({ message: 'This unique piece is currently reserved or out of stock.' });
    }

    const chosenSize = String(size || (product.sizes && product.sizes[0]) || 'Free Size').trim();
    if (product.sizes?.length > 0 && !product.sizes.includes(chosenSize)) {
      return res.status(400).json({ message: `Size "${chosenSize}" is not available for this item.` });
    }

    const cart = await getOrCreateCart(req.user._id);
    const existingQtyAcrossSizes = cart.items
      .filter((i) => String(i.product) === String(productId))
      .reduce((acc, i) => acc + i.quantity, 0);

    if (existingQtyAcrossSizes + qty > avail) {
      return res.status(400).json({
        message: `Only ${avail} unit(s) currently available for "${product.name}".`,
      });
    }

    const existingItem = cart.items.find(
      (i) => String(i.product) === String(productId) && i.size === chosenSize
    );
    if (existingItem) {
      existingItem.quantity += qty;
    } else {
      cart.items.push({ product: product._id, size: chosenSize, quantity: qty });
    }

    await cart.save();
    const data = await formatCartResponse(cart);
    res.json({ ...data, message: 'Added to bag.' });
  } catch (err) {
    next(err);
  }
};

exports.updateCartItem = async (req, res, next) => {
  try {
    const qty = parseInt(req.body.quantity, 10);
    if (Number.isNaN(qty) || qty < 0 || qty > 20) {
      return res.status(400).json({ message: 'Invalid quantity.' });
    }

    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    if (qty === 0) {
      cart.items.pull(item._id);
    } else {
      const product = await Product.findById(item.product);
      if (!product || !product.isActive || product.isDraft) {
        cart.items.pull(item._id);
      } else {
        const avail = getAvailableStock(product);
        const otherQty = cart.items
          .filter((i) => String(i.product) === String(item.product) && String(i._id) !== String(item._id))
          .reduce((acc, i) => acc + i.quantity, 0);

        if (otherQty + qty > avail) {
          return res.status(400).json({
            message: `Only ${avail} unit(s) currently available for "${product.name}".`,
          });
        }
        item.quantity = qty;
      }
    }

    await cart.save();
    const data = await formatCartResponse(cart);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items.pull(req.params.itemId);
    await cart.save();
    const data = await formatCartResponse(cart);
    res.json({ ...data, message: 'Item removed from bag.' });
  } catch (err) {
    next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();
    const data = await formatCartResponse(cart);
    res.json(data);
  } catch (err) {
    next(err);
  }
};

exports.syncGuestCart = async (req, res, next) => {
  try {
    const guestItems = Array.isArray(req.body.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user._id);

    for (const gItem of guestItems) {
      const productId = gItem.productId || gItem.product?._id || gItem.product;
      const qty = Math.max(1, parseInt(gItem.quantity, 10) || 1);
      if (!productId) continue;

      const product = await Product.findOne({ _id: productId, isActive: true, isDraft: false });
      const avail = getAvailableStock(product);
      if (!product || avail <= 0) continue;

      const chosenSize =
        gItem.size && product.sizes.includes(gItem.size)
          ? gItem.size
          : product.sizes[0] || 'Free Size';

      const currentQtyForProd = cart.items
        .filter((i) => String(i.product) === String(product._id))
        .reduce((acc, i) => acc + i.quantity, 0);

      const allowedAdd = Math.max(0, Math.min(qty, avail - currentQtyForProd));
      if (allowedAdd <= 0) continue;

      const existing = cart.items.find(
        (i) => String(i.product) === String(product._id) && i.size === chosenSize
      );
      if (existing) {
        existing.quantity += allowedAdd;
      } else {
        cart.items.push({ product: product._id, size: chosenSize, quantity: allowedAdd });
      }
    }

    await cart.save();
    const data = await formatCartResponse(cart);
    res.json(data);
  } catch (err) {
    next(err);
  }
};
