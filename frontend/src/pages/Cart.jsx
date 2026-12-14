import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Check } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { resolveImageUrl } from '../services/api';
import PageBackBar from '../components/common/PageBackBar';

export default function Cart() {
  const { items, subtotal, shippingCharge, totalAmount, updateQuantity, removeFromCart } = useCart();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();

  const freeThreshold = Number(settings?.freeShippingThreshold ?? 999);
  const amountForFreeShipping = Math.max(0, freeThreshold - subtotal);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-lg bg-beige text-charcoal">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-serif text-3xl font-bold text-charcoal">
          Your Shopping Bag is Empty
        </h1>
        <p className="mt-2 text-sm text-charcoal/70">
          Explore our curated dresses, kurtis, vintage denim, and one-of-a-kind boutique finds.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Discover Finds <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar
        title="Shopping Bag"
        badge={`(${items.reduce((a, b) => a + b.quantity, 0)} items)`}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {amountForFreeShipping > 0 ? (
            <div className="rounded-lg border border-sage/30 bg-sage/10 p-4 text-sm text-charcoal">
              Add <strong>₹{amountForFreeShipping}</strong> more to unlock{' '}
              <strong>FREE Shipping</strong>.
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-sage/30 bg-sage/15 p-4 text-sm font-medium text-sage-dark">
              <Check className="h-4 w-4 shrink-0" /> You have unlocked free shipping on this order.
            </div>
          )}

          {items.map((item) => {
            const prod = item.product || {};
            const mainImg = prod.images?.find((i) => i.isMain) || prod.images?.[0];
            return (
              <div
                key={item._id}
                className="card-boutique flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4">
                  <Link
                    to={`/product/${prod.slug || prod._id}`}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-beige/40"
                  >
                    {mainImg?.url && (
                      <img
                        src={resolveImageUrl(mainImg.url)}
                        alt={prod.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </Link>
                  <div>
                    <Link
                      to={`/product/${prod.slug || prod._id}`}
                      className="font-serif text-lg font-semibold text-charcoal hover:text-sage-dark"
                    >
                      {prod.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-charcoal/65">
                      Size: <strong>{item.size}</strong> • Condition: {prod.condition}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-charcoal">
                      ₹{prod.sellingPrice}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-md border border-charcoal/15 bg-cream px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="p-1 text-charcoal hover:text-sage-dark"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[28px] text-center text-sm font-medium">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= (item.availableStock ?? prod.availableStock ?? prod.stock ?? 1)}
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="p-1 text-charcoal hover:text-sage-dark disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="min-w-[70px] text-right font-semibold text-charcoal">
                    ₹{(prod.sellingPrice || 0) * item.quantity}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item._id)}
                    className="rounded-md p-2 text-charcoal/50 hover:bg-dusty-pink/15 hover:text-dusty-pink-dark"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4">
          <div className="card-boutique sticky top-24 space-y-4 p-6">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              Order Summary
            </h2>
            <div className="space-y-2.5 border-b border-charcoal/10 pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-charcoal/75">Subtotal</span>
                <span className="font-medium">₹{subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-charcoal/75">Shipping</span>
                <span className="font-medium">
                  {shippingCharge === 0 ? 'Free' : `₹${shippingCharge}`}
                </span>
              </div>
              <p className="text-xs text-charcoal/55">
                Have a coupon code? You can apply it at checkout.
              </p>
            </div>
            <div className="flex justify-between text-base font-bold text-charcoal">
              <span>Estimated Total</span>
              <span>₹{totalAmount}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="btn-primary w-full py-3.5"
            >
              Proceed to Checkout <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              to="/shop"
              className="block text-center text-xs font-medium text-sage-dark underline underline-offset-4"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
