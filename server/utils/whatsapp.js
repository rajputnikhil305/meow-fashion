/**
 * WhatsApp Click-to-Chat URL & Message Builder
 */

const normalizePhoneNumber = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
};

const buildWhatsAppOrderMessage = ({ order, storeName = 'THE MEOW FASHION' }) => {
  const addr = order.shippingAddress || {};
  const completeAddress = [
    addr.houseFlat,
    addr.street,
    addr.city,
    addr.state,
    addr.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
  const notesDisplay = order.notes ? order.notes : 'None';

  const itemsLines = (order.items || [])
    .map(
      (item, index) =>
        `${index + 1}. Product: ${item.name}\n` +
        `   Selected Size: ${item.size}\n` +
        `   Quantity: ${item.quantity}\n` +
        `   Price: ₹${item.lineTotal}`
    )
    .join('\n\n');

  const lines = [
    `${storeName} - NEW ORDER`,
    '',
    `Order ID: ${order.orderNumber}`,
    `Customer Name: ${addr.fullName || order.customerSnapshot?.name || ''}`,
    `Phone: ${addr.phone || order.customerSnapshot?.phone || ''}`,
    `Delivery Address: ${completeAddress}`,
    '',
    'ORDER DETAILS:',
    '',
    itemsLines,
    '',
    `Subtotal: ₹${order.subtotal}`,
    `Shipping: ${order.shippingCharge === 0 ? 'Free' : `₹${order.shippingCharge}`}`,
  ];

  if (order.couponDiscount > 0 && order.couponCode) {
    lines.push(`Coupon (${order.couponCode}): -₹${order.couponDiscount}`);
  }

  lines.push(
    `Total Amount: ₹${order.totalAmount}`,
    '',
    `Payment Preference: ${order.paymentMethod}`,
    `Customer Notes: ${notesDisplay}`,
    '',
    'Please confirm my order and share the next steps.'
  );

  return lines.join('\n');
};

const buildWhatsAppClickToChatUrl = ({ phoneNumber, message }) => {
  const normalized = normalizePhoneNumber(phoneNumber);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
};

module.exports = {
  normalizePhoneNumber,
  buildWhatsAppOrderMessage,
  buildWhatsAppClickToChatUrl,
};
