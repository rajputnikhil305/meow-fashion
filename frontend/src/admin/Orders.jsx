import { useEffect, useState } from 'react';
import {
  Eye,
  X,
  Search,
  MessageCircle,
  CheckCircle2,
  XCircle,
  BadgeIndianRupee,
  PackageCheck,
  Truck,
  Package,
  Send,
  Banknote,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { TableSkeleton } from '../components/common/SkeletonLoaders';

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

const REFUND_STATUSES = ['None', 'Requested', 'Processing', 'Completed', 'Rejected'];

const buildCustomerWhatsAppLink = (order, customText = '') => {
  const raw = String(order?.shippingAddress?.phone || order?.customerSnapshot?.phone || '');
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith('0')) digits = `91${digits.slice(1)}`;

  const customerName = order?.shippingAddress?.fullName || order?.customerSnapshot?.name || 'there';
  const msg =
    customText ||
    `Hi ${customerName}, thank you for your order ${order.orderNumber} (₹${order.totalAmount}) at THE MEOW FASHION!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusNote, setStatusNote] = useState('');
  const [refundStatus, setRefundStatus] = useState('None');
  const [refundNote, setRefundNote] = useState('');
  const [refundVerified, setRefundVerified] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());

    api
      .get(`/admin/orders?${params.toString()}`)
      .then(({ data }) => setOrders(data.orders || []))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const openOrderModal = (order) => {
    setSelectedOrder(order);
    setStatusNote('');
    setRefundStatus(order.refundStatus || 'None');
    setRefundNote(order.refundNote || '');
    setRefundVerified(Boolean(order.refundVerified));
  };

  const handleAction = async (endpoint, body = {}) => {
    try {
      const { data } = await api.put(endpoint, body);
      toast.success(data.message);
      setSelectedOrder(data.order);
      setStatusNote('');
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSharePaymentInstructions = async (order) => {
    const customerName = order.shippingAddress?.fullName || order.customerSnapshot?.name || 'there';
    const msg = `Hi ${customerName}, your order ${order.orderNumber} (Total: ₹${order.totalAmount}) at THE MEOW FASHION is available! Please complete payment via UPI / Bank Transfer and reply with your payment screenshot so we can verify and dispatch your order.`;
    const url = buildCustomerWhatsAppLink(order, msg);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    await handleAction(`/admin/orders/${order._id}/payment`, {
      paymentStatus: 'Awaiting UPI Payment',
      note: 'UPI / bank transfer instructions shared on WhatsApp.',
    });
  };

  const handleRejectOrder = async (orderId) => {
    if (!window.confirm('Reject this order?')) return;
    await handleAction(`/admin/orders/${orderId}/reject`, {
      note: statusNote || 'Rejected by store owner',
    });
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Cancel this order and restore stock if confirmed?')) return;
    await handleAction(`/admin/orders/${orderId}/status`, {
      status: 'Cancelled',
      note: statusNote || 'Cancelled by admin',
    });
  };

  const handleRefundUpdate = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    await handleAction(`/admin/orders/${selectedOrder._id}/refund`, {
      refundStatus,
      refundNote,
      refundVerified,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal">
            WhatsApp Orders Management
          </h1>
          <p className="text-xs text-charcoal/65">
            Verify WhatsApp conversations manually, confirm inventory atomically, verify UPI/COD payments separately, and update fulfillment statuses
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOrders();
            }}
            className="flex gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order #, name, phone..."
                className="input-boutique pl-10"
              />
            </div>
            <button type="submit" className="btn-secondary px-4 py-2 text-xs">
              Search
            </button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-boutique w-auto"
          >
            <option value="">All Order Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card-boutique overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream text-xs uppercase text-charcoal/65">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/10">
              {loading ? (
                <tr>
                  <td colSpan={10}>
                    <TableSkeleton rows={6} cols={10} />
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-xs text-charcoal/60">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const waLink = buildCustomerWhatsAppLink(ord);
                  const productSummary =
                    ord.items?.length > 1
                      ? `${ord.items[0].name} (+${ord.items.length - 1} more)`
                      : ord.items?.[0]?.name || '-';

                  return (
                    <tr key={ord._id} className="hover:bg-cream/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3 font-medium">{ord.customerSnapshot?.name}</td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {ord.shippingAddress?.phone || ord.customerSnapshot?.phone}
                      </td>
                      <td className="max-w-[160px] truncate px-4 py-3 text-xs" title={productSummary}>
                        {productSummary}
                      </td>
                      <td className="px-4 py-3 font-semibold">₹{ord.totalAmount}</td>
                      <td className="px-4 py-3 text-xs">{ord.paymentMethod}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            ord.paymentStatus === 'Paid - Manually Verified'
                              ? 'bg-sage/15 text-sage-dark'
                              : ord.paymentStatus === 'Refunded'
                                ? 'bg-dusty-pink/20 text-dusty-pink-dark'
                                : 'bg-beige text-charcoal'
                          }`}
                        >
                          {ord.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            ['Cancelled', 'Rejected'].includes(ord.orderStatus)
                              ? 'bg-dusty-pink/20 text-dusty-pink-dark'
                              : ord.orderStatus === 'Pending WhatsApp Confirmation'
                                ? 'bg-beige text-charcoal'
                                : 'bg-sage/15 text-sage-dark'
                          }`}
                        >
                          {ord.orderStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-[#25D366] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1EB954]"
                              title="Open Customer WhatsApp"
                            >
                              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openOrderModal(ord)}
                            className="inline-flex items-center gap-1 rounded-md bg-beige/70 px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-beige"
                          >
                            <Eye className="h-3.5 w-3.5" /> View Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail & Action Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10 pb-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-charcoal">
                  Order {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-charcoal/60">
                  {new Date(selectedOrder.createdAt).toLocaleString('en-IN')} |{' '}
                  {selectedOrder.stockFinalized
                    ? 'Inventory Atomically Deducted'
                    : 'Inventory Pending Admin Confirmation'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {buildCustomerWhatsAppLink(selectedOrder) && (
                  <a
                    href={buildCustomerWhatsAppLink(selectedOrder)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:bg-[#1EB954]"
                  >
                    <MessageCircle className="h-4 w-4" /> Open Customer WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-md p-2 hover:bg-beige"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-lg bg-cream p-4">
                <p className="mb-1 text-xs font-semibold uppercase text-charcoal/60">
                  Customer Details
                </p>
                <p className="font-medium">{selectedOrder.customerSnapshot?.name}</p>
                <p className="text-xs">
                  Phone: {selectedOrder.shippingAddress?.phone || selectedOrder.customerSnapshot?.phone}
                </p>
                <p className="text-xs">Email: {selectedOrder.customerSnapshot?.email || 'Not provided'}</p>
              </div>
              <div className="rounded-lg bg-cream p-4">
                <p className="mb-1 text-xs font-semibold uppercase text-charcoal/60">
                  Delivery Address
                </p>
                <p className="font-medium">{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-xs">
                  {selectedOrder.shippingAddress?.houseFlat
                    ? `${selectedOrder.shippingAddress.houseFlat}, `
                    : ''}
                  {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city},{' '}
                  {selectedOrder.shippingAddress?.state} -{' '}
                  {selectedOrder.shippingAddress?.postalCode}
                </p>
                {selectedOrder.notes && (
                  <p className="mt-1 text-xs text-sage-dark">Notes: {selectedOrder.notes}</p>
                )}
              </div>
            </div>

            {/* Ordered Items */}
            <div className="mt-5 space-y-2">
              <p className="text-xs font-semibold uppercase text-charcoal/60">
                Ordered Items (Total: ₹{selectedOrder.totalAmount})
              </p>
              {selectedOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg border border-charcoal/10 p-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    {item.image && (
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.name}
                        className="h-12 w-10 rounded object-cover"
                      />
                    )}
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-charcoal/60">
                        SKU: {item.sku} | Size: {item.size} x {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-6 space-y-3 rounded-xl border border-charcoal/10 p-4">
              <p className="text-xs font-semibold uppercase text-charcoal/60">
                Admin Actions (Current Status: {selectedOrder.orderStatus})
              </p>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Optional note (tracking ID, payment verification ref, etc.)..."
                className="input-boutique"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/confirm`, { note: statusNote })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-sage-dark px-3.5 py-2 text-xs font-semibold text-white hover:bg-sage disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Order
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() => handleRejectOrder(selectedOrder._id)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-dusty-pink-dark px-3.5 py-2 text-xs font-semibold text-white hover:bg-dusty-pink disabled:opacity-40"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject Order
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() => handleSharePaymentInstructions(selectedOrder)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-cream px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-beige disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Share Payment Instructions
                </button>

                <button
                  type="button"
                  disabled={
                    selectedOrder.paymentStatus === 'Paid - Manually Verified' ||
                    ['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)
                  }
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/verify-payment`, {
                      note: statusNote,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-charcoal px-3.5 py-2 text-xs font-semibold text-white hover:bg-charcoal/85 disabled:opacity-40"
                >
                  <BadgeIndianRupee className="h-3.5 w-3.5" /> Mark Payment Verified
                </button>

                <button
                  type="button"
                  disabled={
                    selectedOrder.codApproved ||
                    ['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)
                  }
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/approve-cod`, {
                      note: statusNote,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-sage/40 bg-white px-3.5 py-2 text-xs font-medium text-sage-dark hover:bg-sage/10 disabled:opacity-40"
                >
                  <Banknote className="h-3.5 w-3.5" /> Approve COD
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/status`, {
                      status: 'Packed',
                      note: statusNote,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-3.5 py-2 text-xs font-medium hover:bg-cream disabled:opacity-40"
                >
                  <Package className="h-3.5 w-3.5" /> Mark Packed
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/status`, {
                      status: 'Shipped',
                      note: statusNote,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-3.5 py-2 text-xs font-medium hover:bg-cream disabled:opacity-40"
                >
                  <Truck className="h-3.5 w-3.5" /> Mark Shipped
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() =>
                    handleAction(`/admin/orders/${selectedOrder._id}/status`, {
                      status: 'Delivered',
                      note: statusNote,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-3.5 py-2 text-xs font-medium hover:bg-cream disabled:opacity-40"
                >
                  <PackageCheck className="h-3.5 w-3.5" /> Mark Delivered
                </button>

                <button
                  type="button"
                  disabled={['Cancelled', 'Rejected'].includes(selectedOrder.orderStatus)}
                  onClick={() => handleCancelOrder(selectedOrder._id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-dusty-pink px-3.5 py-2 text-xs font-medium text-dusty-pink-dark hover:bg-dusty-pink/15 disabled:opacity-40"
                >
                  Cancel Order
                </button>
              </div>

              <div className="pt-2">
                <p className="mb-1.5 text-[11px] font-medium text-charcoal/60">
                  All Order Statuses:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ORDER_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={selectedOrder.orderStatus === st}
                      onClick={() =>
                        handleAction(`/admin/orders/${selectedOrder._id}/status`, {
                          status: st,
                          note: statusNote,
                        })
                      }
                      className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors ${
                        selectedOrder.orderStatus === st
                          ? 'bg-charcoal text-white'
                          : 'border border-charcoal/15 bg-cream/60 text-charcoal hover:bg-cream'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Separate Payment Status & Refund Management */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-charcoal/10 p-4">
                <p className="text-xs font-semibold uppercase text-charcoal/60">
                  Payment Status ({selectedOrder.paymentMethod})
                </p>
                <select
                  value={selectedOrder.paymentStatus}
                  onChange={(e) =>
                    handleAction(`/admin/orders/${selectedOrder._id}/payment`, {
                      paymentStatus: e.target.value,
                      note: statusNote,
                    })
                  }
                  className="input-boutique"
                >
                  {PAYMENT_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {ps}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-charcoal/60">
                  Managed separately from fulfillment status. Only mark Paid after manually verifying receipt.
                </p>
              </div>

              <form
                onSubmit={handleRefundUpdate}
                className="space-y-2 rounded-xl border border-charcoal/10 p-4"
              >
                <p className="text-xs font-semibold uppercase text-charcoal/60">
                  Refund Status
                </p>
                <select
                  value={refundStatus}
                  onChange={(e) => setRefundStatus(e.target.value)}
                  className="input-boutique"
                >
                  {REFUND_STATUSES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={refundNote}
                  onChange={(e) => setRefundNote(e.target.value)}
                  placeholder="Refund reference note..."
                  className="input-boutique"
                />
                {refundStatus === 'Completed' && (
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-dusty-pink-dark">
                    <input
                      type="checkbox"
                      checked={refundVerified}
                      onChange={(e) => setRefundVerified(e.target.checked)}
                      className="accent-sage-dark"
                    />
                    Confirm refund was processed and verified.
                  </label>
                )}
                <button type="submit" className="btn-secondary px-4 py-1.5 text-xs">
                  Save Refund Status
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
