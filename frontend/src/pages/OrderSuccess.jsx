import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { MessageCircle, Package, Copy, ArrowRight, Clock, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import PageBackBar from '../components/common/PageBackBar';

export default function OrderSuccess() {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);
  const [whatsappUrl, setWhatsappUrl] = useState(location.state?.whatsappUrl || '');
  const [whatsappMessage] = useState(location.state?.whatsappMessage || '');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if ((!order || !whatsappUrl) && id) {
      api
        .get(`/orders/${id}`)
        .then(({ data }) => {
          setOrder(data.order);
          if (data.order?.whatsappUrl) setWhatsappUrl(data.order.whatsappUrl);
        })
        .catch(() => {});
    }
  }, [id, order, whatsappUrl]);

  const handleCopyMessage = async () => {
    if (!whatsappMessage) return;
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      toast.success('Order summary copied!');
    } catch {
      toast.error('Unable to copy automatically.');
    }
  };

  const handleCancelUnconfirmed = async () => {
    if (!order) return;
    if (!window.confirm('Cancel this order and release the reserved items?')) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${order._id}/cancel`, {
        reason: 'Customer cancelled before sending WhatsApp message',
      });
      setOrder(data.order);
      toast.success('Order cancelled and stock released.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const isPendingWhatsApp = order?.orderStatus === 'Pending WhatsApp Confirmation';

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="Order Confirmation" fallbackTo="/orders" />
      <div className="mx-auto max-w-2xl py-6 md:py-10">
        <div className="card-boutique p-6 text-center sm:p-10">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-lg bg-[#25D366]/15 text-[#1EB954]">
          <MessageCircle className="h-8 w-8" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sage-dark">
          Order Saved • One Step Left
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-charcoal">
          {order?.orderStatus === 'Cancelled'
            ? 'Order Cancelled'
            : 'Send Your Order on WhatsApp'}
        </h1>

        {isPendingWhatsApp && (
          <div className="mt-4 rounded-2xl border border-[#25D366]/30 bg-[#25D366]/10 p-4 text-xs leading-relaxed text-charcoal">
            {whatsappUrl ? (
              <>
                <strong>Important:</strong> WhatsApp does not send messages automatically. Please tap the green button below and press <strong>Send</strong> inside WhatsApp to confirm your order with our boutique.
              </>
            ) : (
              <>
                <strong>Order Saved:</strong> Your order is awaiting confirmation from our boutique team. We will contact you shortly via WhatsApp or phone to confirm availability and next steps.
              </>
            )}
            <div className="mt-2 flex items-center justify-center gap-1.5 font-medium text-sage-dark">
              <Clock className="h-3.5 w-3.5" /> Unique items in your order are temporarily reserved for 30 minutes.
            </div>
          </div>
        )}

        {order && (
          <div className="mt-6 space-y-4 rounded-2xl bg-cream p-5 text-left text-sm">
            <div className="flex flex-wrap justify-between gap-3 border-b border-charcoal/10 pb-3">
              <div>
                <p className="text-xs text-charcoal/60">Order ID</p>
                <p className="font-mono font-bold text-charcoal">{order.orderNumber}</p>
              </div>
              <div>
                <p className="text-xs text-charcoal/60">Order Status</p>
                <p className="font-semibold text-sage-dark">{order.orderStatus}</p>
              </div>
              <div>
                <p className="text-xs text-charcoal/60">Payment</p>
                <p className="font-semibold text-charcoal">
                  {order.paymentMethod} ({order.paymentStatus})
                </p>
              </div>
              <div>
                <p className="text-xs text-charcoal/60">Total Amount</p>
                <p className="font-bold text-charcoal">₹{order.totalAmount}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/60">
                Delivery Address
              </p>
              <p className="mt-1 text-xs text-charcoal/85">
                {order.shippingAddress?.fullName} ({order.shippingAddress?.phone})<br />
                {order.shippingAddress?.houseFlat}, {order.shippingAddress?.street},{' '}
                {order.shippingAddress?.city}, {order.shippingAddress?.state} –{' '}
                {order.shippingAddress?.postalCode}
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-3">
          {whatsappUrl && order?.orderStatus !== 'Cancelled' && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full max-w-sm items-center justify-center gap-2 rounded-md bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#1EB954]"
            >
              <MessageCircle className="h-5 w-5" /> Open WhatsApp &amp; Send Order
            </a>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {whatsappMessage && (
              <button
                type="button"
                onClick={handleCopyMessage}
                className="btn-secondary px-4 py-2 text-xs"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Order Text
              </button>
            )}
            <Link to="/orders" className="btn-primary px-5 py-2 text-xs">
              <Package className="h-3.5 w-3.5" /> View My Orders
            </Link>
            <Link to="/shop" className="btn-secondary px-5 py-2 text-xs">
              Continue Shopping <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isPendingWhatsApp && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelUnconfirmed}
              className="mt-2 inline-flex items-center gap-1 text-xs text-dusty-pink-dark underline hover:text-charcoal"
            >
              <XCircle className="h-3.5 w-3.5" />
              {cancelling ? 'Cancelling...' : "I didn't send it - cancel and release stock"}
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
