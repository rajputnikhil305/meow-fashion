const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const StoreSettings = require('../models/StoreSettings');
const InventoryLog = require('../models/InventoryLog');
const { calculateOrderSummary } = require('../utils/calculateOrder');
const { cleanString } = require('../utils/sanitize');
const { sendEmail } = require('../utils/emailService');
const {
  normalizePhoneNumber,
  buildWhatsAppOrderMessage,
  buildWhatsAppClickToChatUrl,
} = require('../utils/whatsapp');

const restoreFinalizedOrderStock = async (order, reasonNote, userId = null) => {
  if (!order.stockFinalized) return;

  order.stockFinalized = false;
  for (const item of order.items) {
    const updated = await Product.findByIdAndUpdate(
      item.product,
      { $inc: { stock: item.quantity, soldCount: -item.quantity } },
      { new: true }
    );
    if (updated) {
      await InventoryLog.create({
        product: updated._id,
        productName: updated.name,
        sku: updated.sku,
        previousStock: updated.stock - item.quantity,
        newStock: updated.stock,
        change: item.quantity,
        reason: 'Order Cancelled',
        note: `${reasonNote} - ${order.orderNumber}`,
        orderId: order._id,
        changedBy: userId,
      });
    }
  }
};

const finalizeOrderStockAtomically = async (order, adminUserId) => {
  if (order.stockFinalized) return;

  const qtyByProduct = new Map();
  for (const item of order.items) {
    const id = String(item.product);
    qtyByProduct.set(id, (qtyByProduct.get(id) || 0) + item.quantity);
  }

  const finalizedEntries = [];

  const rollbackFinalized = async () => {
    for (const entry of finalizedEntries) {
      await Product.findByIdAndUpdate(entry.productId, {
        $inc: { stock: entry.qty, soldCount: -entry.qty },
      });
    }
  };

  for (const [productId, qty] of qtyByProduct.entries()) {
    const updated = await Product.findOneAndUpdate(
      {
        _id: productId,
        isActive: true,
        stock: { $gte: qty },
      },
      {
        $inc: { stock: -qty, soldCount: qty },
      },
      { new: true }
    );

    if (!updated) {
      await rollbackFinalized();
      const err = new Error(
        `Insufficient stock to confirm order "${order.orderNumber}". This item may have already been confirmed for another customer.`
      );
      err.statusCode = 409;
      throw err;
    }

    finalizedEntries.push({
      productId,
      qty,
      previousStock: updated.stock + qty,
      newStock: updated.stock,
      name: updated.name,
      sku: updated.sku,
    });
  }

  order.stockFinalized = true;
  order.reservationActive = false;

  await InventoryLog.insertMany(
    finalizedEntries.map((entry) => ({
      product: entry.productId,
      productName: entry.name,
      sku: entry.sku,
      previousStock: entry.previousStock,
      newStock: entry.newStock,
      change: -entry.qty,
      reason: 'Order Confirmed',
      note: `Confirmed order ${order.orderNumber}`,
      orderId: order._id,
      changedBy: adminUserId,
    }))
  );
};

const resolveBusinessWaDigits = (settings) =>
  normalizePhoneNumber(
    settings?.whatsappNumber ||
      settings?.contactPhone ||
      process.env.WHATSAPP_BUSINESS_NUMBER ||
      ''
  );

exports.previewOrder = async (req, res, next) => {
  try {
    const { items = [], couponCode = '' } = req.body;
    const [summary, settings] = await Promise.all([
      calculateOrderSummary({ items, couponCode }),
      StoreSettings.getSingleton(),
    ]);

    const whatsappConfigured = Boolean(resolveBusinessWaDigits(settings));

    res.json({
      items: summary.items,
      subtotal: summary.subtotal,
      shippingCharge: summary.shippingCharge,
      couponCode: summary.couponCode,
      couponDiscount: summary.couponDiscount,
      totalAmount: summary.totalAmount,
      whatsappConfigured,
    });
  } catch (err) {
    next(err);
  }
};

exports.placeOrder = async (req, res, next) => {
  try {
    const {
      items = [],
      shippingAddress = {},
      paymentMethod = 'COD',
      couponCode = '',
      idempotencyKey = '',
      notes = '',
    } = req.body;

    const settings = await StoreSettings.getSingleton();
    const businessWaDigits = resolveBusinessWaDigits(settings);

    const cleanIdempotency = cleanString(String(idempotencyKey || ''), {
      maxLength: 80,
      allowNewlines: false,
    });
    if (cleanIdempotency) {
      const existingOrder = await Order.findOne({
        idempotencyKey: `${req.user._id}:${cleanIdempotency}`,
      });
      if (existingOrder) {
        const whatsappMessage = buildWhatsAppOrderMessage({
          order: existingOrder,
          storeName: settings.storeName,
        });
        const whatsappUrl = businessWaDigits
          ? buildWhatsAppClickToChatUrl({
              phoneNumber: businessWaDigits,
              message: whatsappMessage,
            })
          : '';
        return res.status(200).json({
          order: existingOrder,
          whatsappUrl,
          whatsappMessage,
          message: whatsappUrl
            ? 'Order saved. Please press Send inside WhatsApp.'
            : 'Order saved! Our boutique team will contact you shortly to confirm.',
          duplicatePrevented: true,
        });
      }
    }

    if (!['COD', 'UPI / Bank Transfer'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Please choose Cash on Delivery or UPI / Bank Transfer.' });
    }

    const cleanAddress = {
      fullName: cleanString(shippingAddress.fullName || '', { maxLength: 100, allowNewlines: false }),
      phone: cleanString(shippingAddress.phone || '', { maxLength: 20, allowNewlines: false }),
      email: cleanString(shippingAddress.email || '', { maxLength: 120, allowNewlines: false }).toLowerCase(),
      houseFlat: cleanString(shippingAddress.houseFlat || '', { maxLength: 120, allowNewlines: false }),
      street: cleanString(shippingAddress.street || '', { maxLength: 250, allowNewlines: false }),
      city: cleanString(shippingAddress.city || '', { maxLength: 100, allowNewlines: false }),
      state: cleanString(shippingAddress.state || '', { maxLength: 100, allowNewlines: false }),
      postalCode: cleanString(shippingAddress.postalCode || '', { maxLength: 20, allowNewlines: false }),
      country: cleanString(shippingAddress.country || 'India', { maxLength: 80, allowNewlines: false }),
    };

    if (
      !cleanAddress.fullName ||
      !cleanAddress.phone ||
      !cleanAddress.houseFlat ||
      !cleanAddress.street ||
      !cleanAddress.city ||
      !cleanAddress.state ||
      !cleanAddress.postalCode
    ) {
      return res.status(400).json({
        message: 'Please complete your full name, mobile number, and full delivery address.',
      });
    }

    if (cleanAddress.email && !/^\S+@\S+\.\S+$/.test(cleanAddress.email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    // Verify latest prices and stock on backend (does NOT permanently reduce stock until admin confirms)
    const summary = await calculateOrderSummary({ items, couponCode });

    if (summary.appliedCoupon) {
      const couponFilter = { _id: summary.appliedCoupon._id, isActive: true };
      if (summary.appliedCoupon.usageLimit !== null && summary.appliedCoupon.usageLimit !== undefined) {
        couponFilter.usedCount = { $lt: summary.appliedCoupon.usageLimit };
      }
      const couponUpdated = await Coupon.findOneAndUpdate(
        couponFilter,
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (!couponUpdated) {
        return res.status(409).json({ message: 'Coupon usage limit was just reached.' });
      }
    }

    const orderNumber = Order.generateOrderNumber();
    const initialPaymentStatus =
      paymentMethod === 'COD' ? 'COD - Payment Pending' : 'Awaiting UPI Payment';

    const order = await Order.create({
      orderNumber,
      user: req.user._id,
      orderChannel: 'WhatsApp',
      customerSnapshot: {
        name: cleanAddress.fullName,
        email: cleanAddress.email || req.user.email || '',
        phone: cleanAddress.phone,
      },
      shippingAddress: cleanAddress,
      items: summary.items,
      subtotal: summary.subtotal,
      shippingCharge: summary.shippingCharge,
      couponCode: summary.couponCode,
      couponDiscount: summary.couponDiscount,
      totalAmount: summary.totalAmount,
      paymentMethod,
      paymentStatus: initialPaymentStatus,
      codApproved: false,
      idempotencyKey: cleanIdempotency ? `${req.user._id}:${cleanIdempotency}` : undefined,
      orderStatus: 'Pending WhatsApp Confirmation',
      reservationActive: false,
      stockFinalized: false,
      statusHistory: [
        {
          status: 'Pending WhatsApp Confirmation',
          note: 'Order saved. Awaiting customer WhatsApp message and manual admin confirmation.',
          updatedBy: req.user._id,
        },
      ],
      notes: cleanString(notes || '', { maxLength: 500 }),
    });

    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });

    const whatsappMessage = buildWhatsAppOrderMessage({
      order,
      storeName: settings.storeName,
    });
    const whatsappUrl = businessWaDigits
      ? buildWhatsAppClickToChatUrl({
          phoneNumber: businessWaDigits,
          message: whatsappMessage,
        })
      : '';

    if (order.customerSnapshot.email) {
      sendEmail({
        to: order.customerSnapshot.email,
        subject: `Order Received: ${order.orderNumber} - ${settings.storeName}`,
        text: `Your order ${order.orderNumber} totaling ₹${order.totalAmount} is saved with status Pending WhatsApp Confirmation.`,
        html: `<h2>Order Received: ${order.orderNumber}</h2><p>Total: <strong>₹${order.totalAmount}</strong> (${order.paymentMethod}). Please send the pre-filled WhatsApp message so we can confirm availability.</p>`,
      }).catch(() => {});
    }

    const cleanOrder = order.toObject();
    delete cleanOrder.idempotencyKey;

    res.status(201).json({
      order: cleanOrder,
      whatsappUrl,
      whatsappMessage,
      message: whatsappUrl
        ? 'Order saved! Please press Send inside WhatsApp to send your order to the store.'
        : 'Order saved! Our boutique team will contact you shortly to confirm your order.',
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const [orders, settings] = await Promise.all([
      Order.find({ user: req.user._id }).select('-idempotencyKey').sort({ createdAt: -1 }),
      StoreSettings.getSingleton(),
    ]);

    const businessWaDigits = resolveBusinessWaDigits(settings);

    const enrichedOrders = orders.map((ord) => {
      const obj = ord.toObject();
      if (businessWaDigits) {
        const msg =
          ord.orderStatus === 'Pending WhatsApp Confirmation'
            ? buildWhatsAppOrderMessage({ order: obj, storeName: settings.storeName })
            : `Hello ${settings.storeName}, checking on my order ${obj.orderNumber}.`;
        obj.whatsappUrl = buildWhatsAppClickToChatUrl({
          phoneNumber: businessWaDigits,
          message: msg,
        });
      }
      return obj;
    });

    res.json({ orders: enrichedOrders });
  } catch (err) {
    next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to view this order.' });
    }

    const settings = await StoreSettings.getSingleton();
    const businessWaDigits = resolveBusinessWaDigits(settings);
    const obj = order.toObject();

    if (businessWaDigits) {
      const msg =
        order.orderStatus === 'Pending WhatsApp Confirmation'
          ? buildWhatsAppOrderMessage({ order: obj, storeName: settings.storeName })
          : `Hello ${settings.storeName}, checking on my order ${obj.orderNumber}.`;
      obj.whatsappUrl = buildWhatsAppClickToChatUrl({
        phoneNumber: businessWaDigits,
        message: msg,
      });
    }

    res.json({ order: obj });
  } catch (err) {
    next(err);
  }
};

exports.cancelMyOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to cancel this order.' });
    }
    if (
      !['Pending WhatsApp Confirmation', 'Awaiting Customer Response', 'Confirmed'].includes(
        order.orderStatus
      )
    ) {
      return res.status(400).json({
        message: `Orders in "${order.orderStatus}" status can no longer be cancelled online.`,
      });
    }

    const reason = cleanString(req.body.reason || 'Cancelled by customer', { maxLength: 300 });
    await restoreFinalizedOrderStock(order, 'Customer cancelled order', req.user._id);

    order.orderStatus = 'Cancelled';
    order.cancellationReason = reason;
    if (order.paymentStatus === 'Paid - Manually Verified') {
      order.refundStatus = 'Requested';
      order.refundNote = 'Customer cancelled verified order; awaiting refund processing.';
    }
    order.statusHistory.push({
      status: 'Cancelled',
      note: reason,
      updatedBy: req.user._id,
    });
    await order.save();

    res.json({ order, message: 'Order cancelled.' });
  } catch (err) {
    next(err);
  }
};

exports.getAdminOrders = async (req, res, next) => {
  try {
    const { status, paymentStatus, search, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (status) filter.orderStatus = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      const q = cleanString(String(search), { maxLength: 80, allowNewlines: false });
      filter.$or = [
        { orderNumber: { $regex: q, $options: 'i' } },
        { 'customerSnapshot.name': { $regex: q, $options: 'i' } },
        { 'customerSnapshot.phone': { $regex: q, $options: 'i' } },
        { 'customerSnapshot.email': { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Order.countDocuments(filter),
    ]);

    res.json({
      orders,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.confirmOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (['Cancelled', 'Rejected'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Rejected or cancelled orders cannot be confirmed.' });
    }

    await finalizeOrderStockAtomically(order, req.user._id);

    order.orderStatus = 'Confirmed';
    order.statusHistory.push({
      status: 'Confirmed',
      note: cleanString(req.body.note || 'Order confirmed by admin; stock deducted atomically.', {
        maxLength: 300,
      }),
      updatedBy: req.user._id,
    });
    await order.save();

    res.json({ order, message: 'Order confirmed and inventory deducted.' });
  } catch (err) {
    next(err);
  }
};

exports.approveCod = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (['Cancelled', 'Rejected'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Cannot approve COD for cancelled/rejected orders.' });
    }

    await finalizeOrderStockAtomically(order, req.user._id);

    order.codApproved = true;
    order.paymentStatus = 'COD - Payment Pending';
    if (
      ['Pending WhatsApp Confirmation', 'Awaiting Customer Response'].includes(order.orderStatus)
    ) {
      order.orderStatus = 'Confirmed';
    }
    order.statusHistory.push({
      status: order.orderStatus,
      note: cleanString(req.body.note || 'Cash on Delivery approved by store owner.', {
        maxLength: 300,
      }),
      updatedBy: req.user._id,
    });
    await order.save();

    res.json({ order, message: 'COD approved and order confirmed.' });
  } catch (err) {
    next(err);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    if (['Cancelled', 'Rejected'].includes(order.orderStatus)) {
      return res.status(400).json({ message: 'Cannot verify payment on a cancelled or rejected order.' });
    }

    await finalizeOrderStockAtomically(order, req.user._id);

    order.paymentStatus = 'Paid - Manually Verified';
    if (
      ['Pending WhatsApp Confirmation', 'Awaiting Customer Response'].includes(order.orderStatus)
    ) {
      order.orderStatus = 'Confirmed';
    }
    order.statusHistory.push({
      status: order.orderStatus,
      note: cleanString(req.body.note || 'Payment verified manually by store owner.', {
        maxLength: 300,
      }),
      updatedBy: req.user._id,
    });
    await order.save();

    res.json({ order, message: 'Payment marked as Paid - Manually Verified.' });
  } catch (err) {
    next(err);
  }
};

exports.rejectOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const reason = cleanString(req.body.note || 'Order rejected by store owner.', { maxLength: 300 });
    await restoreFinalizedOrderStock(order, 'Order rejected by admin', req.user._id);

    order.orderStatus = 'Rejected';
    order.cancellationReason = reason;
    order.statusHistory.push({
      status: 'Rejected',
      note: reason,
      updatedBy: req.user._id,
    });
    await order.save();

    res.json({ order, message: 'Order rejected.' });
  } catch (err) {
    next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note = '' } = req.body;
    if (!Order.ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status.' });
    }

    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const prevStatus = order.orderStatus;
    if (['Cancelled', 'Rejected'].includes(prevStatus) && !['Cancelled', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Cancelled or rejected orders cannot be reopened.' });
    }

    if (
      ['Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'].includes(status) &&
      !order.stockFinalized
    ) {
      await finalizeOrderStockAtomically(order, req.user._id);
    }

    if (['Cancelled', 'Rejected'].includes(status) && !['Cancelled', 'Rejected'].includes(prevStatus)) {
      order.cancellationReason = cleanString(note || `${status} by admin`, { maxLength: 300 });
      await restoreFinalizedOrderStock(order, `${status} by admin`, req.user._id);
      if (order.paymentStatus === 'Paid - Manually Verified' && order.refundStatus === 'None') {
        order.refundStatus = 'Requested';
      }
    }

    order.orderStatus = status;
    order.statusHistory.push({
      status,
      note: cleanString(note, { maxLength: 300 }),
      updatedBy: req.user._id,
    });

    await order.save();
    res.json({ order, message: `Order status updated to "${status}".` });
  } catch (err) {
    next(err);
  }
};

exports.updatePaymentStatus = async (req, res, next) => {
  try {
    const { paymentStatus, note = '' } = req.body;
    if (!Order.PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({ message: 'Invalid payment status.' });
    }

    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'Paid - Manually Verified' && !['Cancelled', 'Rejected'].includes(order.orderStatus)) {
      if (!order.stockFinalized) {
        await finalizeOrderStockAtomically(order, req.user._id);
      }
      if (['Pending WhatsApp Confirmation', 'Awaiting Customer Response'].includes(order.orderStatus)) {
        order.orderStatus = 'Confirmed';
        order.statusHistory.push({
          status: 'Confirmed',
          note: cleanString(note || 'Payment manually verified.', { maxLength: 300 }),
          updatedBy: req.user._id,
        });
      }
    }

    await order.save();
    res.json({ order, message: `Payment status updated to "${paymentStatus}".` });
  } catch (err) {
    next(err);
  }
};

exports.updateRefundStatus = async (req, res, next) => {
  try {
    const { refundStatus, refundNote = '', refundVerified = false } = req.body;
    const allowed = ['None', 'Requested', 'Processing', 'Completed', 'Rejected'];
    if (!allowed.includes(refundStatus)) {
      return res.status(400).json({ message: 'Invalid refund status.' });
    }

    const order = await Order.findById(req.params.id).select('-idempotencyKey');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (refundStatus === 'Completed') {
      if (!refundVerified) {
        return res.status(400).json({
          message:
            'Confirm that the actual refund transaction has been processed before marking it Completed.',
        });
      }
      if (!['Paid - Manually Verified', 'Refunded'].includes(order.paymentStatus)) {
        return res.status(400).json({
          message: 'Cannot mark refund as Completed for an order that was never verified as paid.',
        });
      }
      order.paymentStatus = 'Refunded';
      order.refundVerified = true;
    }

    order.refundStatus = refundStatus;
    order.refundNote = cleanString(refundNote, { maxLength: 300 });
    await order.save();

    res.json({ order, message: `Refund status updated to "${refundStatus}".` });
  } catch (err) {
    next(err);
  }
};
