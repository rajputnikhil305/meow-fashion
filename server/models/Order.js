const mongoose = require('mongoose');
const crypto = require('crypto');

const ORDER_STATUSES = [
  'Pending WhatsApp Confirmation',
  'Awaiting Customer Response',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Rejected',
  'Cancelled',
];

const PAYMENT_STATUSES = [
  'Not Paid',
  'Awaiting UPI Payment',
  'Payment Under Verification',
  'Paid - Manually Verified',
  'COD - Payment Pending',
  'Refunded',
];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    sku: { type: String, required: true },
    image: { type: String, default: '' },
    size: { type: String, default: 'Free Size' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderChannel: {
      type: String,
      enum: ['WhatsApp'],
      default: 'WhatsApp',
    },
    customerSnapshot: {
      name: { type: String, required: true },
      email: { type: String, default: '' },
      phone: { type: String, required: true },
    },
    shippingAddress: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      email: { type: String, trim: true, default: '' },
      houseFlat: { type: String, required: true, trim: true },
      street: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      state: { type: String, required: true, trim: true },
      postalCode: { type: String, required: true, trim: true },
      country: { type: String, trim: true, default: 'India' },
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: '' },
    couponDiscount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['COD', 'UPI / Bank Transfer'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Not Paid',
    },
    codApproved: { type: Boolean, default: false },
    idempotencyKey: { type: String, unique: true, sparse: true },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Pending WhatsApp Confirmation',
    },
    statusHistory: [statusHistorySchema],
    reservationActive: { type: Boolean, default: false },
    reservationExpiresAt: { type: Date, default: null },
    stockFinalized: { type: Boolean, default: false },
    cancellationReason: { type: String, trim: true, default: '' },
    refundStatus: {
      type: String,
      enum: ['None', 'Requested', 'Processing', 'Completed', 'Rejected'],
      default: 'None',
    },
    refundNote: { type: String, trim: true, default: '' },
    refundVerified: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true }
);

orderSchema.statics.generateOrderNumber = function () {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TMF-${y}${m}${d}-${rand}`;
};

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ reservationActive: 1, reservationExpiresAt: 1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
