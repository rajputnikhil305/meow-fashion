import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Tag,
  Truck,
  Banknote,
  Smartphone,
  MessageCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import PageBackBar from '../components/common/PageBackBar';

export default function Checkout() {
  const { user, refreshProfile } = useAuth();
  const { items, clearCart } = useCart();
  const { settings } = useStoreSettings();
  const navigate = useNavigate();

  const defaultAddr = useMemo(
    () => user?.addresses?.find((a) => a.isDefault) || user?.addresses?.[0] || null,
    [user]
  );

  const splitSavedStreet = (addr) => {
    if (!addr) return { houseFlat: '', street: '' };
    if (addr.houseFlat) {
      return { houseFlat: addr.houseFlat, street: addr.street || '' };
    }
    const raw = String(addr.street || '');
    const commaIdx = raw.indexOf(',');
    if (commaIdx > 0) {
      return {
        houseFlat: raw.slice(0, commaIdx).trim(),
        street: raw.slice(commaIdx + 1).trim(),
      };
    }
    return { houseFlat: '', street: raw };
  };

  const initialSplit = splitSavedStreet(defaultAddr);

  const [customerDetails, setCustomerDetails] = useState({
    fullName: defaultAddr?.fullName || user?.name || '',
    phone: defaultAddr?.phone || user?.phone || '',
    email: user?.email || '',
  });

  const [deliveryAddress, setDeliveryAddress] = useState({
    houseFlat: initialSplit.houseFlat,
    street: initialSplit.street,
    city: defaultAddr?.city || '',
    state: defaultAddr?.state || '',
    postalCode: defaultAddr?.postalCode || '',
    country: defaultAddr?.country || 'India',
  });

  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?._id || 'new');
  const [addressLabel, setAddressLabel] = useState('Home');
  const [notes, setNotes] = useState('');
  const [saveAddress, setSaveAddress] = useState(!(user?.addresses?.length > 0));

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  useEffect(() => {
    if (defaultAddr) {
      const parsed = splitSavedStreet(defaultAddr);
      setSelectedAddressId((prev) => (prev === 'new' || !prev ? defaultAddr._id : prev));
      setCustomerDetails((prev) => ({
        fullName: prev.fullName || defaultAddr.fullName || user?.name || '',
        phone: prev.phone || defaultAddr.phone || user?.phone || '',
        email: prev.email || user?.email || '',
      }));
      setDeliveryAddress((prev) => ({
        ...prev,
        houseFlat: prev.houseFlat || parsed.houseFlat,
        street: prev.street || parsed.street,
        city: prev.city || defaultAddr.city || '',
        state: prev.state || defaultAddr.state || '',
        postalCode: prev.postalCode || defaultAddr.postalCode || '',
        country: defaultAddr.country || 'India',
      }));
    } else if (user) {
      setCustomerDetails((prev) => ({
        fullName: prev.fullName || user.name || '',
        phone: prev.phone || user.phone || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [defaultAddr, user]);

  useEffect(() => {
    api
      .get('/coupons/active')
      .then(({ data }) => setActiveCoupons(data.coupons || []))
      .catch(() => {});
  }, []);

  const fetchServerPreview = async (codeToUse = appliedCoupon) => {
    if (items.length === 0) {
      setLoadingPreview(false);
      return;
    }
    setLoadingPreview(true);
    try {
      const payloadItems = items.map((i) => ({
        productId: i.product?._id,
        size: i.size,
        quantity: i.quantity,
      }));
      const { data } = await api.post('/orders/preview', {
        items: payloadItems,
        couponCode: codeToUse,
      });
      setPreview(data);
    } catch (err) {
      toast.error(err.message || 'Unable to verify cart items.');
      if (codeToUse) {
        setAppliedCoupon('');
      }
    } finally {
      setLoadingPreview(false);
    }
  };

  useEffect(() => {
    fetchServerPreview(appliedCoupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const handleApplyCoupon = async (e, overrideCode = '') => {
    if (e) e.preventDefault();
    const code = (overrideCode || couponInput).trim().toUpperCase();
    if (!code) return;
    try {
      const { data } = await api.post('/coupons/validate', {
        code,
        subtotal: preview?.subtotal || 0,
      });
      setCouponInput(data.code);
      setAppliedCoupon(data.code);
      toast.success(data.message);
      await fetchServerPreview(data.code);
    } catch (err) {
      toast.error(err.message || 'Invalid coupon.');
    }
  };

  const handleRemoveCoupon = async () => {
    setAppliedCoupon('');
    setCouponInput('');
    await fetchServerPreview('');
  };

  const handlePlaceOrderOnWhatsApp = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;

    const { fullName, phone, email } = customerDetails;
    const { houseFlat, street, city, state, postalCode, country } = deliveryAddress;

    if (!fullName.trim() || !phone.trim()) {
      toast.error('Please enter your Full Name and Mobile Number.');
      return;
    }
    if (!houseFlat.trim() || !street.trim() || !city.trim() || !state.trim() || !postalCode.trim()) {
      toast.error('Please complete all required Delivery Address fields.');
      return;
    }

    setPlacingOrder(true);
    try {
      const payloadItems = items.map((i) => ({
        productId: i.product?._id,
        size: i.size,
        quantity: i.quantity,
      }));

      if (saveAddress && selectedAddressId === 'new') {
        try {
          await api.post('/auth/addresses', {
            label: addressLabel.trim() || 'Home',
            fullName: fullName.trim(),
            phone: phone.trim(),
            houseFlat: houseFlat.trim(),
            street: street.trim(),
            city: city.trim(),
            state: state.trim(),
            postalCode: postalCode.trim(),
            country: country || 'India',
            isDefault: !(user?.addresses?.length > 0),
          });
          await refreshProfile();
        } catch {
          // Non-blocking if address validation/save fails; order still proceeds
        }
      }

      const { data } = await api.post('/orders', {
        items: payloadItems,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          houseFlat: houseFlat.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: country || 'India',
        },
        paymentMethod,
        couponCode: appliedCoupon,
        idempotencyKey,
        notes: notes.trim(),
      });

      await clearCart();

      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }

      toast.success(data.message || 'Order saved successfully!');
      navigate(`/order-success/${data.order._id}`, {
        state: {
          order: data.order,
          whatsappUrl: data.whatsappUrl,
          whatsappMessage: data.whatsappMessage,
        },
      });
    } catch (err) {
      toast.error(err.message || 'Could not place order.');
      setPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-charcoal">No Items in Bag</h1>
        <p className="mt-2 text-sm text-charcoal/70">
          Add a curated boutique find to your bag before checking out.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="Checkout" />

      <form onSubmit={handlePlaceOrderOnWhatsApp} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Customer Details */}
          <div className="card-boutique space-y-4 p-6">
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              1. Customer Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerDetails.fullName}
                  onChange={(e) =>
                    setCustomerDetails({ ...customerDetails, fullName: e.target.value })
                  }
                  placeholder="Ananya Sharma"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerDetails.phone}
                  onChange={(e) =>
                    setCustomerDetails({ ...customerDetails, phone: e.target.value })
                  }
                  placeholder="9876543210"
                  className="input-boutique"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={customerDetails.email}
                  onChange={(e) =>
                    setCustomerDetails({ ...customerDetails, email: e.target.value })
                  }
                  placeholder="you@example.com"
                  className="input-boutique"
                />
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="card-boutique space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-semibold text-charcoal">
                2. Delivery Address
              </h2>
              <Truck className="h-5 w-5 text-sage-dark" />
            </div>

            {user?.addresses?.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-charcoal/70">
                    Choose a Saved Address ({user.addresses.length}):
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId('new');
                      setSaveAddress(true);
                      setDeliveryAddress({
                        houseFlat: '',
                        street: '',
                        city: '',
                        state: '',
                        postalCode: '',
                        country: 'India',
                      });
                    }}
                    className={`rounded-md border px-3 py-1 text-xs font-semibold transition ${
                      selectedAddressId === 'new'
                        ? 'border-charcoal bg-charcoal text-white'
                        : 'border-charcoal/20 bg-white text-charcoal hover:border-charcoal'
                    }`}
                  >
                    + Add / Use New Address
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {user.addresses.map((addr) => {
                    const isSelected = selectedAddressId === addr._id;
                    const parsed = splitSavedStreet(addr);
                    return (
                      <button
                        key={addr._id}
                        type="button"
                        onClick={() => {
                          setSelectedAddressId(addr._id);
                          setSaveAddress(false);
                          setCustomerDetails((prev) => ({
                            ...prev,
                            fullName: addr.fullName || prev.fullName,
                            phone: addr.phone || prev.phone,
                          }));
                          setDeliveryAddress({
                            houseFlat: parsed.houseFlat,
                            street: parsed.street,
                            city: addr.city || '',
                            state: addr.state || '',
                            postalCode: addr.postalCode || '',
                            country: addr.country || 'India',
                          });
                        }}
                        className={`rounded-xl border p-3 text-left text-xs transition ${
                          isSelected
                            ? 'border-sage bg-sage/10 ring-1 ring-sage'
                            : 'border-charcoal/15 bg-cream hover:border-sage/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-charcoal">
                            {addr.label || 'Saved'} {addr.isDefault ? '(Default)' : ''}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sage-dark" />
                          )}
                        </div>
                        <p className="mt-0.5 font-medium text-charcoal/85">{addr.fullName}</p>
                        <p className="mt-0.5 line-clamp-2 text-charcoal/70">
                          {[parsed.houseFlat, parsed.street].filter(Boolean).join(', ')}, {addr.city},{' '}
                          {addr.state} – {addr.postalCode}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  House / Flat Number *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress.houseFlat}
                  onChange={(e) =>
                    setDeliveryAddress({ ...deliveryAddress, houseFlat: e.target.value })
                  }
                  placeholder="Flat 4B, Rose Residency"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Street / Area *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress.street}
                  onChange={(e) =>
                    setDeliveryAddress({ ...deliveryAddress, street: e.target.value })
                  }
                  placeholder="MG Road, Indiranagar"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress.city}
                  onChange={(e) =>
                    setDeliveryAddress({ ...deliveryAddress, city: e.target.value })
                  }
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress.state}
                  onChange={(e) =>
                    setDeliveryAddress({ ...deliveryAddress, state: e.target.value })
                  }
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Pincode *
                </label>
                <input
                  type="text"
                  required
                  value={deliveryAddress.postalCode}
                  onChange={(e) =>
                    setDeliveryAddress({ ...deliveryAddress, postalCode: e.target.value })
                  }
                  placeholder="560038"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-charcoal/75">
                  Delivery Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Landmark, preferred timing..."
                  className="input-boutique"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-charcoal/80">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => {
                    setSaveAddress(e.target.checked);
                    if (e.target.checked) setSelectedAddressId('new');
                  }}
                  className="accent-sage-dark"
                />
                Save this delivery address to my account
              </label>
              {saveAddress && (
                <input
                  type="text"
                  value={addressLabel}
                  onChange={(e) => setAddressLabel(e.target.value)}
                  placeholder="Label (Home / Work)"
                  className="input-boutique w-40 py-1 text-xs"
                />
              )}
            </div>
          </div>

          {/* Payment Options */}
          <div className="card-boutique space-y-4 p-6">
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              3. Payment Method
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  paymentMethod === 'COD'
                    ? 'border-charcoal bg-cream'
                    : 'border-charcoal/15 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-sage-dark"
                />
                <div>
                  <span className="flex items-center gap-1.5 font-medium text-charcoal">
                    <Banknote className="h-4 w-4 text-sage-dark" /> Cash on Delivery (COD)
                  </span>
                  <p className="mt-0.5 text-xs text-charcoal/65">
                    Pay in cash when your order arrives. Payment stays pending until delivery confirmation.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  paymentMethod === 'UPI / Bank Transfer'
                    ? 'border-charcoal bg-cream'
                    : 'border-charcoal/15 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'UPI / Bank Transfer'}
                  onChange={() => setPaymentMethod('UPI / Bank Transfer')}
                  className="mt-1 accent-sage-dark"
                />
                <div>
                  <span className="flex items-center gap-1.5 font-medium text-charcoal">
                    <Smartphone className="h-4 w-4 text-sage-dark" /> UPI / Bank Transfer
                  </span>
                  <p className="mt-0.5 text-xs text-charcoal/65">
                    Our store owner will share UPI / bank details on WhatsApp and verify your payment manually.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary & WhatsApp Action */}
        <div className="lg:col-span-5">
          <div className="card-boutique sticky top-24 space-y-5 p-6">
            <h2 className="font-serif text-xl font-bold text-charcoal">
              Order Summary
            </h2>

            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {(preview?.items || items).map((item, idx) => {
                const imgUrl = item.image || item.product?.images?.[0]?.url;
                const name = item.name || item.product?.name;
                const price = item.lineTotal ?? (item.product?.sellingPrice || 0) * item.quantity;
                return (
                  <div key={idx} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3">
                      {imgUrl && (
                        <img
                          src={resolveImageUrl(imgUrl)}
                          alt={name}
                          className="h-14 w-12 rounded-lg object-cover"
                        />
                      )}
                      <div>
                        <p className="font-medium text-charcoal">{name}</p>
                        <p className="text-xs text-charcoal/60">
                          Size: {item.size} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold">₹{price}</span>
                  </div>
                );
              })}
            </div>

            {/* Coupon */}
            <div className="border-y border-charcoal/10 py-4">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal/70">
                <Tag className="h-3.5 w-3.5 text-sage-dark" /> Apply Coupon
              </p>
              {settings?.couponPromoEnabled && settings?.couponPromoText && (
                <p className="mb-2 rounded-md bg-sage/10 px-2.5 py-1.5 text-[11px] font-medium text-sage-dark">
                  {settings.couponPromoText}
                </p>
              )}
              {activeCoupons.length > 0 && !appliedCoupon && (
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-charcoal/65">Available:</span>
                  {activeCoupons.map((c) => (
                    <button
                      key={c._id || c.code}
                      type="button"
                      disabled={loadingPreview}
                      onClick={() => handleApplyCoupon(null, c.code)}
                      className="rounded border border-dashed border-sage bg-sage/10 px-2 py-0.5 text-[11px] font-semibold text-sage-dark hover:bg-sage/20"
                      title={c.description || ''}
                    >
                      {c.code} ({c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`})
                    </button>
                  ))}
                </div>
              )}
              {appliedCoupon ? (
                <div className="flex items-center justify-between rounded-xl bg-sage/15 px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-sage-dark">
                    <CheckCircle2 className="h-4 w-4" /> {appliedCoupon} applied
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="underline hover:text-charcoal"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter code (e.g. MEOW10)"
                    className="input-boutique flex-1 uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="btn-secondary px-4 py-2 text-xs"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>

            {/* Verified Totals */}
            {loadingPreview || !preview ? (
              <p className="text-sm text-charcoal/60">Calculating verified totals...</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-charcoal/75">Subtotal</span>
                  <span>₹{preview.subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-charcoal/75">Shipping Charges</span>
                  <span>
                    {preview.shippingCharge === 0 ? 'Free' : `₹${preview.shippingCharge}`}
                  </span>
                </div>
                {preview.couponDiscount > 0 && (
                  <div className="flex justify-between text-sage-dark">
                    <span>Coupon Discount ({preview.couponCode})</span>
                    <span>-₹{preview.couponDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-charcoal/10 pt-3 text-lg font-bold text-charcoal">
                  <span>Total Amount</span>
                  <span>₹{preview.totalAmount}</span>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={placingOrder || loadingPreview}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-md bg-[#25D366] px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-[#1EB954] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MessageCircle className="h-5 w-5" />
              {placingOrder ? 'Saving Order & Opening WhatsApp...' : 'PLACE ORDER ON WHATSAPP'}
            </button>

            <p className="text-center text-[11px] leading-relaxed text-charcoal/65">
              Clicking above saves your order &amp; temporarily reserves unique pieces for 30 minutes, then opens WhatsApp so you can manually press <strong>Send</strong>.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
