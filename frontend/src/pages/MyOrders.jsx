import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, CheckCircle2, XCircle, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { ListCardSkeleton } from '../components/common/SkeletonLoaders';
import PageBackBar from '../components/common/PageBackBar';

const TRACKING_STEPS = [
  'Pending WhatsApp Confirmation',
  'Awaiting Customer Response',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    api
      .get('/orders/my-orders')
      .then(({ data }) => setOrders(data.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      const { data } = await api.put(`/orders/${orderId}/cancel`, {
        reason: 'Cancelled by customer',
      });
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return <ListCardSkeleton count={3} />;
  }

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="My Orders" badge={`(${orders.length})`} />

      {orders.length === 0 ? (
        <div className="card-boutique p-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-charcoal/40" />
          <p className="text-sm text-charcoal/70">You haven&apos;t placed any orders yet.</p>
          <Link to="/shop" className="btn-primary mt-6">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const currentStepIdx = TRACKING_STEPS.indexOf(order.orderStatus);
            const isCancelled = ['Cancelled', 'Rejected'].includes(order.orderStatus);
            const canCancel = [
              'Pending WhatsApp Confirmation',
              'Awaiting Customer Response',
              'Confirmed',
            ].includes(order.orderStatus);

            return (
              <div key={order._id} className="card-boutique overflow-hidden p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
                  <div>
                    <p className="font-mono text-lg font-bold text-charcoal">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-charcoal/60">
                      Placed on{' '}
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-cream px-3 py-1 font-medium text-charcoal">
                      {order.paymentMethod} | Payment: <strong>{order.paymentStatus}</strong>
                    </span>
                    <span
                      className={`rounded px-3 py-1 font-semibold ${
                        isCancelled
                          ? 'bg-dusty-pink/20 text-dusty-pink-dark'
                          : 'bg-sage/15 text-sage-dark'
                      }`}
                    >
                      {order.orderStatus}
                    </span>
                    <span className="ml-1 text-base font-bold text-charcoal">
                      ₹{order.totalAmount}
                    </span>
                  </div>
                </div>

                {/* Tracking Progress */}
                {isCancelled ? (
                  <div className="my-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-dusty-pink/10 p-3 text-xs text-dusty-pink-dark">
                    <span className="flex items-center gap-1.5 font-medium">
                      <XCircle className="h-4 w-4" /> Order Cancelled
                      {order.cancellationReason ? `: ${order.cancellationReason}` : ''}
                    </span>
                    {order.refundStatus && order.refundStatus !== 'None' && (
                      <span className="font-semibold">
                        Refund Status: {order.refundStatus}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                    {TRACKING_STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div
                          key={step}
                          className={`flex flex-col items-center rounded-xl p-2 text-center text-[10px] ${
                            done
                              ? 'bg-sage/15 font-semibold text-sage-dark'
                              : 'bg-cream/70 text-charcoal/45'
                          }`}
                        >
                          <CheckCircle2
                            className={`mb-1 h-4 w-4 ${
                              done ? 'text-sage-dark' : 'text-charcoal/25'
                            }`}
                          />
                          {step}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Items */}
                <div className="space-y-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-3">
                        {item.image && (
                          <img
                            src={resolveImageUrl(item.image)}
                            alt={item.name}
                            className="h-14 w-12 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <p className="font-medium text-charcoal">{item.name}</p>
                          <p className="text-xs text-charcoal/60">
                            Size: {item.size} × {item.quantity} • ₹{item.unitPrice}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold">₹{item.lineTotal}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/10 pt-4 text-xs text-charcoal/70">
                  <div>
                    Ship to: {order.shippingAddress?.fullName},{' '}
                    {order.shippingAddress?.houseFlat ? `${order.shippingAddress.houseFlat}, ` : ''}
                    {order.shippingAddress?.street}, {order.shippingAddress?.city} (
                    {order.shippingAddress?.postalCode})
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.whatsappUrl && (
                      <a
                        href={order.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#25D366] px-4 py-2 font-semibold text-white hover:bg-[#1EB954]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {order.orderStatus === 'Pending WhatsApp Confirmation'
                          ? 'Send Order on WhatsApp'
                          : 'Contact Store on WhatsApp'}
                      </a>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => handleCancelOrder(order._id)}
                        className="rounded-md border border-dusty-pink px-4 py-2 font-medium text-dusty-pink-dark hover:bg-dusty-pink hover:text-white"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
