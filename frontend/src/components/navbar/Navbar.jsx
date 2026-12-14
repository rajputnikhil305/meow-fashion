import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  X,
  ChevronDown,
  SlidersHorizontal,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import api, { resolveImageUrl } from '../../services/api';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

export default function Navbar() {
  const { settings, categories } = useStoreSettings();
  const { isAuthenticated, user } = useAuth();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const activeCollection = searchParams.get('collection') || '';
  const activeCategory = searchParams.get('category') || '';
  const urlSearchQuery = searchParams.get('search') || '';
  const isShopRoute = location.pathname === '/shop';

  const isHomeActive = location.pathname === '/';
  const isNewArrivalsActive = isShopRoute && activeCollection === 'new-arrivals';
  const isBestDealsActive = isShopRoute && activeCollection === 'best-deals';
  const isCategoriesActive = isShopRoute && Boolean(activeCategory);
  const isShopAllActive =
    isShopRoute && !isNewArrivalsActive && !isBestDealsActive && !isCategoriesActive;

  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [catSheetOpen, setCatSheetOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchTerm, setSearchTerm] = useState(urlSearchQuery);
  const [suggestions, setSuggestions] = useState([]);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    setSearchTerm(urlSearchQuery);
  }, [urlSearchQuery]);

  useEffect(() => {
    const q = searchTerm.trim();
    if (!searchFocused || q.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get(`/products/suggestions?q=${encodeURIComponent(q)}`)
        .then(({ data }) => setSuggestions(data.suggestions || []))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchTerm, searchFocused]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchFocused(false);
    setSuggestions([]);
    if (q) {
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  const linkStyle = (active) =>
    `whitespace-nowrap text-sm font-medium transition-colors ${
      active ? 'text-sage-dark underline underline-offset-4' : 'text-charcoal/85 hover:text-sage-dark'
    }`;

  const quickTabStyle = (active) =>
    `shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-center text-xs transition-colors md:w-full ${
      active
        ? 'bg-charcoal font-semibold text-white'
        : 'bg-stone-100 font-medium text-charcoal hover:bg-stone-200'
    }`;

  const renderSuggestions = () =>
    searchFocused && suggestions.length > 0 ? (
      <div className="absolute inset-x-0 top-full z-50 mt-1 divide-y divide-charcoal/10 rounded-lg border border-charcoal/15 bg-white shadow-lg">
        {suggestions.map((item) => {
          const img = item.images?.[0]?.url;
          return (
            <Link
              key={item._id}
              to={`/product/${item.slug || item._id}`}
              onClick={() => {
                setSearchFocused(false);
                setSuggestions([]);
              }}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-cream"
            >
              <div className="flex min-w-0 items-center gap-3">
                {img && (
                  <img
                    src={resolveImageUrl(img)}
                    alt={item.name}
                    className="h-9 w-8 shrink-0 rounded object-cover"
                  />
                )}
                <span className="truncate font-medium text-charcoal">{item.name}</span>
              </div>
              <span className="shrink-0 text-xs font-semibold text-sage-dark">
                ₹{item.sellingPrice}
              </span>
            </Link>
          );
        })}
      </div>
    ) : null;

  return (
    <>
      <header ref={searchContainerRef} className="sticky top-0 z-40 w-full">
        {settings?.announcementEnabled && (settings?.announcementText || (settings?.couponPromoEnabled && settings?.couponPromoText)) && (
          <div className="bg-charcoal px-4 py-1.5 text-center text-xs tracking-wide text-cream">
            <span>{settings.announcementText}</span>
            {settings?.couponPromoEnabled &&
              settings?.couponPromoText &&
              !String(settings.announcementText || '')
                .toLowerCase()
                .includes(String(settings.couponPromoText).toLowerCase()) && (
                <span>
                  {settings.announcementText ? ' • ' : ''}
                  {settings.couponPromoText}
                </span>
              )}
          </div>
        )}

        <div className="border-b border-charcoal/10 bg-cream/95 backdrop-blur-md">
          {/* Row 1: Brand & Icons (Desktop nav appears only at xl >= 1280px) */}
          <div className="flex w-full items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 md:px-8 lg:px-12">
            {/* Left: Logo + Brand Name */}
            <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5">
              <BrandLogo className="h-8 w-auto shrink-0 sm:h-9" showTextFallback={false} />
              <div className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-serif text-sm font-bold tracking-wide text-charcoal sm:text-base md:text-lg">
                  {settings?.storeName || 'THE MEOW FASHION'}
                </span>
                <span className="truncate text-[9px] font-medium tracking-[0.2em] text-sage-dark sm:text-[10px]">
                  {settings?.storeSubtitle || "WOMEN'S BOUTIQUE"}
                </span>
              </div>
            </Link>

            {/* Center: Desktop Navigation Links (Only >= 1280px) */}
            <nav className="hidden items-center gap-4 xl:flex xl:gap-5">
              <Link to="/" className={linkStyle(isHomeActive)}>
                Home
              </Link>
              <Link to="/shop" className={linkStyle(isShopAllActive)}>
                Shop All
              </Link>
              <Link
                to="/shop?collection=new-arrivals"
                className={linkStyle(isNewArrivalsActive)}
              >
                New Arrivals
              </Link>

              <div
                className="relative"
                onMouseEnter={() => setCatMenuOpen(true)}
                onMouseLeave={() => setCatMenuOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCatMenuOpen((p) => !p)}
                  className={`flex items-center gap-1 ${linkStyle(isCategoriesActive)}`}
                >
                  Categories <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {catMenuOpen && (
                  <div className="absolute left-0 top-full w-60 pt-2">
                    <div className="rounded-lg border border-charcoal/10 bg-white p-2 shadow-lg">
                      {categories.length === 0 ? (
                        <Link
                          to="/shop"
                          className="block rounded-md px-3 py-2 text-sm text-charcoal hover:bg-cream"
                          onClick={() => setCatMenuOpen(false)}
                        >
                          Browse All Items
                        </Link>
                      ) : (
                        categories.map((cat) => (
                          <Link
                            key={cat._id}
                            to={`/shop?category=${cat.slug}`}
                            onClick={() => setCatMenuOpen(false)}
                            className={`block rounded-md px-3 py-2 text-sm transition-colors ${
                              activeCategory === cat.slug
                                ? 'bg-sage/15 font-semibold text-sage-dark'
                                : 'text-charcoal hover:bg-cream hover:text-sage-dark'
                            }`}
                          >
                            {cat.name}
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/shop?collection=best-deals"
                className={linkStyle(isBestDealsActive)}
              >
                Best Deals
              </Link>
            </nav>

            {/* Desktop Inline Search Bar (Only >= 1280px) */}
            <div className="relative hidden flex-1 xl:block xl:max-w-xl">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center rounded-full border border-stone-200/90 bg-white pr-1.5 shadow-sm transition-all focus-within:border-stone-800 focus-within:ring-2 focus-within:ring-stone-900/10"
              >
                <Search className="pointer-events-none ml-4 h-4 w-4 shrink-0 text-charcoal/45" />
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search dresses, kurtis, tops, brands..."
                  className="w-full bg-transparent px-3 py-2 text-sm text-charcoal placeholder:text-charcoal/45 focus:outline-none"
                />
                <div className="flex shrink-0 items-center gap-1">
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setSuggestions([]);
                      }}
                      className="rounded-full p-1 text-charcoal/50 hover:bg-stone-100 hover:text-charcoal"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="rounded-full bg-stone-900 p-1.5 text-white transition hover:bg-stone-700"
                    aria-label="Search products"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
              {renderSuggestions()}
            </div>

            {/* Right: Wishlist, Cart, Profile / Account */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Link
                to="/wishlist"
                className="relative rounded-md p-2 text-charcoal transition-colors hover:bg-beige"
                aria-label="Wishlist"
              >
                <Heart className="h-5 w-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded bg-dusty-pink px-1 text-[10px] font-semibold text-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="relative rounded-md p-2 text-charcoal transition-colors hover:bg-beige"
                aria-label="Shopping Bag"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded bg-charcoal px-1 text-[10px] font-semibold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>

              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded-md border border-charcoal/20 bg-white px-2.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-sage hover:bg-beige/40 sm:px-3 sm:text-sm"
                aria-label={isAuthenticated ? 'Profile' : 'Sign In'}
              >
                <User className="h-4 w-4 text-sage-dark" />
                <span className="hidden sm:inline">
                  {isAuthenticated ? user?.name?.split(' ')[0] || 'Profile' : 'Sign In'}
                </span>
              </Link>
            </div>
          </div>

          {/* Row 2 (< 1280px): Pill Search Bar */}
          <div className="border-t border-charcoal/10 bg-cream/60 px-3 py-2 xl:hidden">
            <div className="relative">
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center rounded-full border border-stone-200/90 bg-white pr-1.5 shadow-sm transition-all focus-within:border-stone-800 focus-within:ring-2 focus-within:ring-stone-900/10"
              >
                <Search className="pointer-events-none ml-3.5 h-4 w-4 shrink-0 text-charcoal/50" />
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Search for dresses, tops, kurtis & styles..."
                  className="w-full bg-transparent px-2.5 py-2 text-xs text-charcoal placeholder:text-charcoal/45 focus:outline-none sm:text-sm"
                />
                <div className="flex shrink-0 items-center gap-1">
                  {searchTerm ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setSuggestions([]);
                      }}
                      className="rounded-full p-1 text-charcoal/55 hover:bg-stone-100 hover:text-charcoal"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <Link
                      to="/shop"
                      className="rounded-full p-1 text-charcoal/60 hover:bg-stone-100 hover:text-charcoal"
                      aria-label="Filter catalog"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  <button
                    type="submit"
                    className="rounded-full bg-stone-900 p-1.5 text-white transition hover:bg-stone-700"
                    aria-label="Search products"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
              {renderSuggestions()}
            </div>
          </div>

          {/* Row 3 (< 1280px, Home Page Only): Full-Width Horizontal Quick-Nav Tab Bar */}
          {isHomeActive && (
            <nav
              aria-label="Quick navigation tabs"
              className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto border-t border-charcoal/10 bg-white px-3 py-2 md:grid md:grid-cols-5 md:gap-2.5 md:px-6 xl:hidden"
            >
              <Link to="/" className={quickTabStyle(isHomeActive)}>
                Home
              </Link>
              <Link to="/shop" className={quickTabStyle(isShopAllActive)}>
                Shop All
              </Link>
              <Link to="/shop?collection=new-arrivals" className={quickTabStyle(isNewArrivalsActive)}>
                New Arrivals
              </Link>
              <Link to="/shop?collection=best-deals" className={quickTabStyle(isBestDealsActive)}>
                Best Deals
              </Link>
              <button
                type="button"
                onClick={() => setCatSheetOpen(true)}
                className={quickTabStyle(isCategoriesActive)}
              >
                Categories
              </button>
            </nav>
          )}
        </div>
      </header>

      {/* Categories Quick Sheet for < 1280px Quick-Nav Bar */}
      {catSheetOpen && (
        <div
          className="fixed inset-0 z-[999] flex items-end bg-charcoal/55 backdrop-blur-sm sm:items-center sm:justify-center xl:hidden"
          onClick={() => setCatSheetOpen(false)}
        >
          <div
            className="max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-charcoal/10 pb-3">
              <h3 className="font-serif text-lg font-bold text-charcoal">
                Browse Categories
              </h3>
              <button
                type="button"
                onClick={() => setCatSheetOpen(false)}
                className="rounded-md p-1.5 text-charcoal hover:bg-beige"
                aria-label="Close categories"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat.slug}`}
                  onClick={() => setCatSheetOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2 transition-colors ${
                    activeCategory === cat.slug
                      ? 'border-charcoal bg-cream font-semibold'
                      : 'border-charcoal/10 bg-white hover:bg-cream'
                  }`}
                >
                  {cat.image?.url ? (
                    <img
                      src={resolveImageUrl(cat.image.url)}
                      alt={cat.name}
                      className="h-12 w-12 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-12 w-12 shrink-0 rounded-lg bg-beige" />
                  )}
                  <span className="line-clamp-2 text-xs font-medium text-charcoal">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
