const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const StoreSettings = require('../models/StoreSettings');
const Order = require('../models/Order');
const InventoryLog = require('../models/InventoryLog');

let lastReservationCheckAt = 0;
let activeReservationPromise = null;

/**
 * Release stock reservations on expired unconfirmed WhatsApp orders.
 * Throttled for high-frequency storefront reads; pass { force: true } on checkout.
 */
const releaseExpiredReservations = async ({ force = false } = {}) => {
  const nowMs = Date.now();
  if (!force && nowMs - lastReservationCheckAt < 30000) {
    return;
  }
  if (activeReservationPromise) {
    return activeReservationPromise;
  }

  activeReservationPromise = (async () => {
    try {
      const now = new Date();
      const expiredOrders = await Order.find({
        orderStatus: 'Pending WhatsApp Confirmation',
        reservationActive: true,
        reservationExpiresAt: { $lte: now },
      }).limit(25);

      for (const ord of expiredOrders) {
        const claimed = await Order.findOneAndUpdate(
          { _id: ord._id, reservationActive: true },
          {
            $set: {
              reservationActive: false,
              orderStatus: 'Cancelled',
              cancellationReason: 'Temporary stock reservation expired before confirmation.',
            },
            $push: {
              statusHistory: {
                status: 'Cancelled',
                note: 'Temporary stock reservation expired automatically.',
              },
            },
          },
          { new: true }
        );

        if (!claimed) continue;

        for (const item of claimed.items) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.product, reservedStock: { $gte: item.quantity } },
            { $inc: { reservedStock: -item.quantity } },
            { new: true }
          );
          if (updated) {
            await InventoryLog.create({
              product: updated._id,
              productName: updated.name,
              sku: updated.sku,
              previousStock: updated.stock,
              newStock: updated.stock,
              change: 0,
              reason: 'Reservation Released',
              note: `Expired reservation released for ${claimed.orderNumber} (${item.quantity} unit)`,
              orderId: claimed._id,
            });
          }
        }
      }
      lastReservationCheckAt = Date.now();
    } finally {
      activeReservationPromise = null;
    }
  })();

  return activeReservationPromise;
};

/**
 * Server-side order calculation.
 * Never trusts prices, discounts, shipping, or totals from client requests.
 */
const calculateOrderSummary = async ({ items = [], couponCode = '' }) => {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Cart is empty.');
    err.statusCode = 400;
    throw err;
  }

  await releaseExpiredReservations({ force: true });

  // Merge duplicate product+size entries safely
  const normalizedItems = [];
  const mergeMap = new Map();
  for (const item of items) {
    const productId = String(item.productId || item.product || '').trim();
    const size = String(item.size || '').trim();
    const quantity = Number(item.quantity);

    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      const err = new Error('Invalid cart item or quantity.');
      err.statusCode = 400;
      throw err;
    }

    const key = `${productId}::${size}`;
    if (mergeMap.has(key)) {
      mergeMap.get(key).quantity += quantity;
    } else {
      const entry = { productId, size, quantity };
      mergeMap.set(key, entry);
      normalizedItems.push(entry);
    }
  }

  const productIds = [...new Set(normalizedItems.map((i) => i.productId))];
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
    isDraft: false,
  });

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const productQtyTotals = new Map();
  for (const entry of normalizedItems) {
    productQtyTotals.set(
      entry.productId,
      (productQtyTotals.get(entry.productId) || 0) + entry.quantity
    );
  }

  const orderItems = [];
  let subtotal = 0;

  for (const entry of normalizedItems) {
    const product = productMap.get(entry.productId);
    if (!product) {
      const err = new Error('One or more products are no longer available.');
      err.statusCode = 400;
      throw err;
    }

    const selectedSize = entry.size || (product.sizes && product.sizes[0]) || 'Free Size';
    if (product.sizes && product.sizes.length > 0 && !product.sizes.includes(selectedSize)) {
      const err = new Error(`Selected size "${selectedSize}" is unavailable for "${product.name}".`);
      err.statusCode = 400;
      throw err;
    }

    const availableStock = Math.max(0, (product.stock || 0) - (product.reservedStock || 0));
    const totalRequestedForProduct = productQtyTotals.get(entry.productId);
    if (availableStock < totalRequestedForProduct) {
      const err = new Error(
        availableStock === 0
          ? `"${product.name}" is currently reserved or out of stock.`
          : `Only ${availableStock} unit(s) currently available for "${product.name}".`
      );
      err.statusCode = 400;
      throw err;
    }

    const unitPrice = Number(product.sellingPrice);
    const lineTotal = Math.round(unitPrice * entry.quantity * 100) / 100;
    subtotal += lineTotal;

    const mainImage =
      (product.images.find((img) => img.isMain) || product.images[0] || {}).url || '';

    orderItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      image: mainImage,
      size: selectedSize,
      quantity: entry.quantity,
      unitPrice,
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;

  const settings = await StoreSettings.getSingleton();
  const baseShipping = Number(settings.shippingCharge ?? 31);
  const freeThreshold = Number(settings.freeShippingThreshold ?? 999);
  const shippingCharge = subtotal >= freeThreshold ? 0 : baseShipping;

  let couponDiscount = 0;
  let appliedCoupon = null;
  const trimmedCode = String(couponCode || '').trim().toUpperCase();

  if (trimmedCode) {
    const coupon = await Coupon.findOne({ code: trimmedCode, isActive: true });
    if (!coupon) {
      const err = new Error('Invalid or inactive coupon code.');
      err.statusCode = 400;
      throw err;
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      const err = new Error('This coupon has expired.');
      err.statusCode = 400;
      throw err;
    }
    if (
      coupon.usageLimit !== null &&
      coupon.usageLimit !== undefined &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      const err = new Error('This coupon has reached its usage limit.');
      err.statusCode = 400;
      throw err;
    }
    if (subtotal < (coupon.minOrderAmount || 0)) {
      const err = new Error(
        `Minimum order amount of ₹${coupon.minOrderAmount} is required for this coupon.`
      );
      err.statusCode = 400;
      throw err;
    }

    if (coupon.discountType === 'percentage') {
      couponDiscount = (subtotal * coupon.discountValue) / 100;
      if (coupon.maxDiscount && coupon.maxDiscount > 0) {
        couponDiscount = Math.min(couponDiscount, coupon.maxDiscount);
      }
    } else {
      couponDiscount = coupon.discountValue;
    }

    couponDiscount = Math.min(Math.round(couponDiscount * 100) / 100, subtotal);
    appliedCoupon = coupon;
  }

  const totalAmount = Math.max(0, Math.round((subtotal + shippingCharge - couponDiscount) * 100) / 100);

  return {
    items: orderItems,
    subtotal,
    shippingCharge,
    couponCode: appliedCoupon ? appliedCoupon.code : '',
    couponDiscount,
    totalAmount,
    appliedCoupon,
  };
};

module.exports = {
  calculateOrderSummary,
  releaseExpiredReservations,
};
