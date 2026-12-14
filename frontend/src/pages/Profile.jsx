import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  LogOut,
  Pencil,
  Package,
  Heart,
  MapPin,
  MessageCircle,
  User as UserIcon,
  Check,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import api, { resolveImageUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useWishlist } from '../context/WishlistContext';
import { ListCardSkeleton } from '../components/common/SkeletonLoaders';
import SavedAddressBook from '../components/common/SavedAddressBook';
import { maskEmail } from '../utils/maskEmail';

const ORDER_STATUS_BADGE = {
  'Pending WhatsApp Confirmation': 'bg-amber-100 text-amber-800',
  'Awaiting Customer Response': 'bg-amber-100 text-amber-800',
  Confirmed: 'bg-sage/20 text-sage-dark',
  Packed: 'bg-sage/25 text-sage-dark',
  Shipped: 'bg-sage/30 text-charcoal',
  'Out for Delivery': 'bg-sage text-white',
  Delivered: 'bg-charcoal text-white',
  Rejected: 'bg-dusty-pink/25 text-dusty-pink-dark',
  Cancelled: 'bg-dusty-pink/20 text-dusty-pink-dark',
};

export default function Profile() {
  const navigate = useNavigate();
  const { settings } = useStoreSettings();
  const { wishlist, wishlistCount } = useWishlist();
  const {
    user,
    isAuthenticated,
    loading: authLoading,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    refreshProfile,
  } = useAuth();

  const [authTab, setAuthTab] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '' });
    }
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders([]);
      return;
    }
    let active = true;
    setLoadingOrders(true);
    api
      .get('/orders/my-orders')
      .then(({ data }) => {
        if (active) setOrders(data.orders || []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmittingAuth(true);
    try {
      await loginCustomer(loginForm.email, loginForm.password);
      toast.success('Signed in successfully');
    } catch (err) {
      toast.error(err.message || 'Sign in failed.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (regForm.password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSubmittingAuth(true);
    try {
      await registerCustomer(regForm);
      toast.success('Account created! Welcome to THE MEOW FASHION.');
    } catch (err) {
      toast.error(err.message || 'Could not create account.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', profileForm);
      await refreshProfile();
      toast.success('Profile updated');
      setEditingProfile(false);
    } catch (err) {
      toast.error(err.message || 'Could not update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = () => {
    logoutCustomer();
    toast.success('Signed out');
  };

  const storeWhatsApp = (settings?.whatsappNumber || '').replace(/\D/g, '');

  return (
    <div className="min-h-screen w-full bg-cream text-charcoal">
      {/* Minimal Standalone Top Header (Logo + Name + Back) */}
      <header className="sticky top-0 z-30 border-b border-charcoal/10 bg-white/95 backdrop-blur-md">
        <div className="flex w-full items-center justify-between gap-3 px-4 py-3 md:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-auto shrink-0 sm:h-10" showTextFallback={false} />
            <div className="flex flex-col leading-tight">
              <span className="font-serif text-sm font-bold tracking-wider text-charcoal sm:text-base">
                {settings?.storeName || 'THE MEOW FASHION'}
              </span>
              <span className="text-[9px] font-medium tracking-[0.2em] text-sage-dark sm:text-[10px]">
                {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary min-h-[36px] px-3.5 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
        </div>
      </header>

      <main className="w-full px-4 py-6 md:px-8 md:py-8 lg:px-12">
        {authLoading ? (
          <ListCardSkeleton count={3} />
        ) : !isAuthenticated ? (
          /* Logged Out View: Sleek Centered Sign In / Sign Up Card */
          <div className="mx-auto max-w-md pt-2 sm:pt-6">
            <div className="card-boutique p-6 sm:p-8">
              <div className="mb-5 text-center">
                <h1 className="font-serif text-2xl font-bold text-charcoal">
                  {authTab === 'login' ? 'Sign In to Your Profile' : 'Create Your Account'}
                </h1>
                <p className="mt-1 text-xs text-charcoal/65">
                  View your order history, wishlist finds, and faster checkout
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-cream p-1">
                <button
                  type="button"
                  onClick={() => setAuthTab('login')}
                  className={`rounded-md py-2 text-xs font-semibold transition ${
                    authTab === 'login' ? 'bg-charcoal text-white' : 'text-charcoal/70 hover:text-charcoal'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthTab('register')}
                  className={`rounded-md py-2 text-xs font-semibold transition ${
                    authTab === 'register' ? 'bg-charcoal text-white' : 'text-charcoal/70 hover:text-charcoal'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authTab === 'login' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-charcoal/75">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      placeholder="you@example.com"
                      className="input-boutique"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-charcoal/75">Password *</label>
                      <Link to="/forgot-password" className="text-xs text-sage-dark underline">
                        Forgot password?
                      </Link>
                    </div>
                    <input
                      type="password"
                      required
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      placeholder="Enter your password"
                      className="input-boutique"
                    />
                  </div>
                  <button type="submit" disabled={submittingAuth} className="btn-primary w-full py-3">
                    {submittingAuth ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-charcoal/75">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.name}
                      onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                      placeholder="Your full name"
                      className="input-boutique"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-charcoal/75">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        placeholder="you@example.com"
                        className="input-boutique"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-charcoal/75">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="Mobile number"
                        className="input-boutique"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-charcoal/75">
                      Password (min 8 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      className="input-boutique"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-charcoal/75">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                      className="input-boutique"
                    />
                  </div>
                  <button type="submit" disabled={submittingAuth} className="btn-primary w-full py-3">
                    {submittingAuth ? 'Creating Account...' : 'Create Account'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* Logged In Dashboard */
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Profile Header */}
            <div className="card-boutique p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-beige text-charcoal">
                    <UserIcon className="h-6 w-6 text-sage-dark" />
                  </div>
                  <div>
                    <h1 className="font-serif text-xl font-bold text-charcoal sm:text-2xl">
                      {user?.name}
                    </h1>
                    <p className="text-xs text-charcoal/70 sm:text-sm">
                      {maskEmail(user?.email)}
                      {user?.phone ? ` | ${user.phone}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingProfile((p) => !p)}
                    className="btn-secondary min-h-[38px] px-4 py-1.5 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit Profile
                  </button>
                  <Link
                    to="/account"
                    className="btn-secondary min-h-[38px] px-4 py-1.5 text-xs"
                  >
                    <MapPin className="h-3.5 w-3.5" /> Addresses &amp; Password
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md border border-dusty-pink bg-white px-4 py-1.5 text-xs font-semibold text-dusty-pink-dark transition hover:bg-dusty-pink hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Logout
                  </button>
                </div>
              </div>

              {editingProfile && (
                <form
                  onSubmit={handleSaveProfile}
                  className="mt-5 grid grid-cols-1 gap-3 border-t border-charcoal/10 pt-4 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    placeholder="Full name"
                    className="input-boutique py-2 text-xs sm:text-sm"
                  />
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    placeholder="Phone number"
                    className="input-boutique py-2 text-xs sm:text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="btn-primary min-h-[38px] flex-1 py-2 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" /> {savingProfile ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProfile(false)}
                      className="btn-secondary min-h-[38px] px-3 py-2 text-xs"
                      aria-label="Cancel edit"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Two-Column Dashboard: Saved Wishlist Shortcut + Orders */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Saved Wishlist Shortcut */}
              <div className="space-y-4 lg:col-span-4">
                <div className="card-boutique p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-charcoal">
                      <Heart className="h-4 w-4 text-dusty-pink-dark" /> Saved Wishlist ({wishlistCount})
                    </h2>
                    <Link to="/wishlist" className="text-xs font-medium text-sage-dark underline">
                      Open All
                    </Link>
                  </div>
                  {wishlist.length === 0 ? (
                    <p className="text-xs text-charcoal/65">
                      No saved pieces yet. Tap the heart icon on any item while shopping.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {wishlist.slice(0, 6).map((item) => {
                        const img = item.images?.find((i) => i.isMain) || item.images?.[0];
                        return (
                          <Link
                            key={item._id}
                            to={`/product/${item.slug || item._id}`}
                            className="aspect-[3/4] overflow-hidden rounded-lg border border-charcoal/10 bg-beige/40"
                          >
                            {img?.url && (
                              <img
                                src={resolveImageUrl(img.url)}
                                alt={item.name}
                                className="h-full w-full object-cover object-top"
                              />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                  <Link to="/wishlist" className="btn-secondary mt-4 w-full py-2 text-xs">
                    Manage Wishlist
                  </Link>
                </div>

                <SavedAddressBook compact />
              </div>

              {/* My Orders & Order History */}
              <div className="lg:col-span-8">
                <div className="card-boutique p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between border-b border-charcoal/10 pb-3">
                    <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-charcoal">
                      <Package className="h-5 w-5 text-sage-dark" /> My Orders &amp; Order History ({orders.length})
                    </h2>
                    <Link to="/shop" className="text-xs font-medium text-sage-dark underline">
                      Continue Shopping
                    </Link>
                  </div>

                  {loadingOrders ? (
                    <ListCardSkeleton count={2} />
                  ) : orders.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm text-charcoal/70">
                        You have not placed any orders yet.
                      </p>
                      <Link to="/shop" className="btn-primary mt-4 px-5 py-2.5 text-xs">
                        Browse Boutique
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {orders.map((ord) => (
                        <div
                          key={ord._id}
                          className="rounded-xl border border-charcoal/10 bg-cream/60 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/10 pb-2.5">
                            <div>
                              <p className="font-mono text-xs font-bold text-charcoal sm:text-sm">
                                {ord.orderNumber}
                              </p>
                              <p className="text-[11px] text-charcoal/60">
                                {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded px-2.5 py-0.5 text-[11px] font-semibold ${
                                  ORDER_STATUS_BADGE[ord.orderStatus] || 'bg-white text-charcoal'
                                }`}
                              >
                                {ord.orderStatus}
                              </span>
                              <span className="font-serif text-base font-bold text-charcoal">
                                ₹{ord.totalAmount}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-3">
                            {(ord.items || []).map((item, idx) => (
                              <div key={idx} className="flex items-center gap-2.5 rounded-lg bg-white p-2 pr-3">
                                {item.image && (
                                  <img
                                    src={resolveImageUrl(item.image)}
                                    alt={item.name}
                                    className="h-12 w-10 rounded object-cover object-top"
                                  />
                                )}
                                <div className="text-xs">
                                  <p className="line-clamp-1 font-medium text-charcoal">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-charcoal/60">
                                    Size: {item.size} | Qty: {item.quantity} | ₹{item.lineTotal}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                            <span className="text-charcoal/65">
                              Payment: {ord.paymentMethod} ({ord.paymentStatus})
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                              {storeWhatsApp && (
                                <a
                                  href={`https://wa.me/${storeWhatsApp}?text=${encodeURIComponent(
                                    `Hi THE MEOW FASHION, checking on my order ${ord.orderNumber}.`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-sage/40 bg-white px-3 py-1.5 text-[11px] font-semibold text-sage-dark hover:bg-sage/10"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Store
                                </a>
                              )}
                              <Link
                                to={`/order-success/${ord._id}`}
                                className="btn-secondary min-h-[30px] px-3 py-1 text-[11px]"
                              >
                                View Details
                              </Link>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
