import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Ruler,
  ShieldCheck,
  AlertCircle,
  ZoomIn,
  X,
  Info,
  Truck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import api, { resolveImageUrl } from '../services/api';
import { SeoHead } from '../components/common/SeoManager';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import ProductCard from '../components/products/ProductCard';
import PageBackBar from '../components/common/PageBackBar';
import { ProductDetailsSkeleton } from '../components/common/SkeletonLoaders';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { settings } = useStoreSettings();

  const shippingFee = Number(settings?.shippingCharge ?? 31);
  const freeThreshold = Number(settings?.freeShippingThreshold ?? 999);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const [openAccordions, setOpenAccordions] = useState({
    specs: true,
    measurements: false,
    notes: false,
  });

  const galleryTrackRef = useRef(null);
  const resumeTimerRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);

  const pauseTemporarily = useCallback((resumeAfterMs = 0) => {
    setGalleryPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    if (resumeAfterMs > 0) {
      resumeTimerRef.current = setTimeout(() => {
        setGalleryPaused(false);
      }, resumeAfterMs);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const loadProduct = (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      api
        .get(`/products/${id}`, { forceRefresh: true })
        .then(({ data }) => {
          if (!active) return;
          const p = data.product;
          setProduct(p);
          setRelated(data.related || []);
          if (showSpinner) {
            const imgs = p.images || [];
            const mainIdx = imgs.findIndex((img) => img.isMain);
            const startIdx = mainIdx >= 0 ? mainIdx : 0;
            setActiveIdx(startIdx);
            setSelectedSize(p.sizes?.[0] || 'Free Size');
          }

          // Save to Recently Viewed Products and load strictly the 3 most recent items
          try {
            const prev = JSON.parse(localStorage.getItem('tmf_recently_viewed') || '[]');
            const filtered = (Array.isArray(prev) ? prev : []).filter((item) => item._id !== p._id);
            setRecentlyViewed(filtered.slice(0, 3));
            const next = [p, ...filtered].slice(0, 4);
            localStorage.setItem('tmf_recently_viewed', JSON.stringify(next));
          } catch {
            setRecentlyViewed([]);
          }
        })
        .catch(() => {
          if (active && showSpinner) setProduct(null);
        })
        .finally(() => {
          if (active && showSpinner) setLoading(false);
        });
    };

    loadProduct(true);
    const onFocus = () => loadProduct(false);
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
    };
  }, [id]);

  const images = product?.images || [];
  const imageCount = images.length;

  const scrollToImage = useCallback(
    (index, instant = false) => {
      if (imageCount === 0) return;
      const target = ((index % imageCount) + imageCount) % imageCount;
      setActiveIdx(target);
      const el = galleryTrackRef.current;
      if (el && el.clientWidth > 0) {
        el.scrollTo({
          left: target * el.clientWidth,
          behavior: instant ? 'auto' : 'smooth',
        });
      }
    },
    [imageCount]
  );

  // Sync initial main image position after product renders
  useEffect(() => {
    if (!loading && imageCount > 1 && galleryTrackRef.current) {
      scrollToImage(activeIdx, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, product?._id]);

  // 1.5-second continuous auto-scroll when multiple images exist
  useEffect(() => {
    if (imageCount <= 1 || galleryPaused || zoomOpen) return undefined;
    const timer = setInterval(() => {
      scrollToImage(activeIdx + 1);
    }, 1500);
    return () => clearInterval(timer);
  }, [imageCount, galleryPaused, zoomOpen, activeIdx, scrollToImage]);

  if (loading) {
    return <ProductDetailsSkeleton />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="font-serif text-3xl font-bold text-charcoal">Item Not Found</h2>
        <p className="mt-2 text-sm text-charcoal/70">
          This boutique item may have been sold or removed.
        </p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse Available Items
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product._id);
  const availStock =
    product.availableStock ??
    Math.max(0, (product.stock || 0) - (product.reservedStock || 0));
  const outOfStock = availStock <= 0;
  const selectedImage = images[activeIdx]?.url || images[0]?.url || '';

  const prevImage = () => {
    if (imageCount < 2) return;
    pauseTemporarily(3500);
    scrollToImage(activeIdx - 1);
  };

  const nextImage = () => {
    if (imageCount < 2) return;
    pauseTemporarily(3500);
    scrollToImage(activeIdx + 1);
  };

  const handleGalleryScroll = () => {
    const el = galleryTrackRef.current;
    if (!el || !el.clientWidth || imageCount < 2) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIdx && idx >= 0 && idx < imageCount) {
      setActiveIdx(idx);
    }
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0 || imageCount < 2 || !galleryTrackRef.current) return;
    pauseTemporarily();
    dragStateRef.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: galleryTrackRef.current.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active || !galleryTrackRef.current) return;
    const dx = e.pageX - st.startX;
    if (Math.abs(dx) > 6) {
      st.moved = true;
    }
    galleryTrackRef.current.scrollLeft = st.scrollLeft - dx;
  };

  const finishMouseDrag = () => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;
    setIsDragging(false);
    if (galleryTrackRef.current && galleryTrackRef.current.clientWidth) {
      const nearest = Math.round(
        galleryTrackRef.current.scrollLeft / galleryTrackRef.current.clientWidth
      );
      scrollToImage(nearest);
    }
    pauseTemporarily(3000);
  };

  const handleBuyNow = async () => {
    const ok = await addToCart(product, selectedSize, 1);
    if (ok) navigate('/checkout');
  };

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const measurementEntries = Object.entries(product.measurements || {}).filter(
    ([k, v]) => v && k !== 'notes'
  );
  const seoImages = images.map((img) => resolveImageUrl(img.url)).filter(Boolean);
  const productSlugPath = `/product/${product.slug || product._id}`;
  const productDescription = (product.description || `${product.name} at THE MEOW FASHION women's boutique.`).slice(0, 160);
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: seoImages,
    description: productDescription,
    sku: product.sku || product._id,
    brand: {
      '@type': 'Brand',
      name: product.brand || 'THE MEOW FASHION',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: String(product.sellingPrice || 0),
      availability: outOfStock
        ? 'https://schema.org/OutOfStock'
        : 'https://schema.org/InStock',
      url: `https://themeowfashion.vercel.app${productSlugPath}`,
    },
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-4 md:px-8 md:py-6 lg:px-12">
      <SeoHead
        title={`${product.name} – ₹${product.sellingPrice} | THE MEOW FASHION`}
        description={productDescription}
        keywords={`${product.name}, ${product.category?.name || "women's boutique"}, ${product.brand || 'THE MEOW FASHION'}`}
        image={seoImages[0]}
        canonicalPath={productSlugPath}
        type="product"
        jsonLd={productJsonLd}
      />
      <PageBackBar
        title={product.name}
        badge={product.category?.name || null}
        fallbackTo="/shop"
      />

      {/* Balanced Full-Width Sticky 2-Column Layout */}
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-12 lg:gap-10">
        {/* Left Column: Sticky Vertical Thumbnail Strip + Main 3:4 Portrait Viewer */}
        <div className="md:sticky md:top-24 md:col-span-6 lg:col-span-6">
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {imageCount > 1 && (
              <div className="no-scrollbar flex shrink-0 flex-row gap-2.5 overflow-x-auto pb-1 sm:max-h-[620px] sm:flex-col sm:overflow-y-auto sm:pb-0">
                {images.map((img, idx) => (
                  <button
                    key={img._id || idx}
                    type="button"
                    onClick={() => {
                      pauseTemporarily(3500);
                      scrollToImage(idx);
                    }}
                    className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                      activeIdx === idx
                        ? 'border-stone-900 ring-1 ring-stone-900'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    aria-label={`View photo ${idx + 1}`}
                  >
                    <img
                      src={resolveImageUrl(img.url)}
                      alt={`${product.name} ${idx + 1}`}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main 3:4 Portrait Image Frame (Zero Side Bars) */}
            <div
              tabIndex={0}
              onMouseEnter={() => pauseTemporarily()}
              onMouseLeave={() => {
                finishMouseDrag();
                setGalleryPaused(false);
              }}
              onTouchStart={() => pauseTemporarily()}
              onTouchEnd={() => pauseTemporarily(3000)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') prevImage();
                if (e.key === 'ArrowRight') nextImage();
              }}
              className="relative aspect-[3/4] max-h-[620px] w-full flex-1 select-none overflow-hidden rounded-xl bg-stone-100 focus:outline-none"
            >
              {imageCount > 0 ? (
                <>
                  <div
                    ref={galleryTrackRef}
                    onScroll={handleGalleryScroll}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={finishMouseDrag}
                    className={`no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth ${
                      imageCount > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
                    }`}
                  >
                    {images.map((img, idx) => (
                      <div
                        key={img._id || `main-${idx}`}
                        className="h-full w-full shrink-0 snap-center"
                      >
                        <img
                          src={resolveImageUrl(img.url)}
                          alt={`${product.name} view ${idx + 1}`}
                          draggable={false}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          onClick={() => {
                            if (dragStateRef.current.moved) {
                              dragStateRef.current.moved = false;
                              return;
                            }
                            setZoomOpen(true);
                          }}
                          className="h-full w-full cursor-zoom-in object-cover object-top"
                        />
                      </div>
                    ))}
                  </div>

                  {imageCount > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          prevImage();
                        }}
                        className="absolute left-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-white"
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          nextImage();
                        }}
                        className="absolute right-2.5 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-white"
                        aria-label="Next image"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>

                      <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/85 px-2.5 py-1 shadow-sm backdrop-blur-sm">
                        {images.map((_, idx) => (
                          <button
                            key={`img-dot-${idx}`}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              pauseTemporarily(3500);
                              scrollToImage(idx);
                            }}
                            aria-label={`Go to image ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              idx === activeIdx
                                ? 'w-5 bg-stone-900'
                                : 'w-1.5 bg-stone-300 hover:bg-stone-400'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white/95 px-3 py-1.5 text-xs font-medium text-charcoal shadow-sm transition hover:bg-cream"
                  >
                    <ZoomIn className="h-3.5 w-3.5" /> Zoom Image
                  </button>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-charcoal/40">
                  No Image Available
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Tight Buying Essentials + Collapsible Accordions */}
        <div className="space-y-4 md:col-span-6 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.category?.name && (
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="rounded bg-beige px-3 py-1 text-xs font-medium text-charcoal"
              >
                {product.category.name}
              </Link>
            )}
            <span className="rounded bg-sage/15 px-3 py-1 text-xs font-semibold text-sage-dark">
              Condition: {product.condition}
            </span>
            {availStock === 1 && (
              <span className="rounded bg-dusty-pink px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                ONLY 1 PIECE AVAILABLE
              </span>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-charcoal/60">
              {product.brand} | SKU: {product.sku}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-charcoal sm:text-3xl lg:text-4xl">
              {product.name}
            </h1>
          </div>

          <div className="rounded-xl border border-charcoal/10 bg-white/90 p-4 backdrop-blur-sm">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-charcoal">
                ₹{product.sellingPrice}
              </span>
              {product.originalPriceVerified !== false &&
                Number(product.originalPrice) > Number(product.sellingPrice) && (
                  <>
                    <span className="text-base text-charcoal/45 line-through">
                      MRP ₹{product.originalPrice}
                    </span>
                    <span className="rounded bg-dusty-pink px-2.5 py-0.5 text-xs font-semibold text-white">
                      {product.discountPercent ||
                        Math.round(
                          ((Number(product.originalPrice) - Number(product.sellingPrice)) /
                            Number(product.originalPrice)) *
                            100
                        )}
                      % OFF (Save ₹{product.originalPrice - product.sellingPrice})
                    </span>
                  </>
                )}
            </div>
            <p className="mt-1 text-xs font-medium text-sage-dark">
              Curated Boutique Price | Cleaned, steamed &amp; quality-verified
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-charcoal/80">
              <Truck className="h-3.5 w-3.5 shrink-0 text-sage-dark" />
              <span>
                {shippingFee === 0 || (freeThreshold > 0 && Number(product.sellingPrice) >= freeThreshold)
                  ? 'Free Shipping on this order'
                  : freeThreshold > 0
                    ? `Shipping: ₹${shippingFee} (Free on orders over ₹${freeThreshold})`
                    : `Standard Shipping: ₹${shippingFee}`}
              </span>
            </p>
          </div>

          <p className="text-sm leading-relaxed text-charcoal/85">
            {product.description}
          </p>

          <div className="rounded-xl border border-sage/30 bg-sage/10 px-4 py-3 text-xs leading-relaxed text-charcoal/85">
            <strong className="font-semibold text-sage-dark">
              Stock Availability:
            </strong>{' '}
            {outOfStock
              ? 'Currently out of stock.'
              : `${availStock} ${availStock === 1 ? 'piece' : 'pieces'} currently available.`}
          </div>

          {/* Size Selector */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-charcoal/70">
                Select Size
              </p>
              <button
                type="button"
                onClick={() => setGuideOpen((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sage-dark underline"
              >
                <Info className="h-3.5 w-3.5" /> Size &amp; Condition Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(product.sizes || ['Free Size']).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`rounded-md border px-4 py-2 text-sm font-medium transition-colors ${
                    selectedSize === sz
                      ? 'border-charcoal bg-charcoal text-white'
                      : 'border-charcoal/20 bg-white text-charcoal hover:border-charcoal'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {guideOpen && (
            <div className="rounded-xl border border-charcoal/15 bg-white p-4 text-xs leading-relaxed text-charcoal/80">
              <p className="font-semibold text-charcoal">Condition Guide:</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                <li><strong>Like New:</strong> No visible signs of wear, crisp fabric.</li>
                <li><strong>Excellent:</strong> Gently worn with minimal normal wash softness.</li>
                <li><strong>Good:</strong> Noticeable light wear or subtle fade, noted honestly below.</li>
              </ul>
              <p className="mt-2 font-semibold text-charcoal">Measurement Tip:</p>
              <p className="mt-0.5">
                Compare the flat-lay garment measurements listed below against a similar item you already own.
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, selectedSize, 1)}
              className="btn-primary flex-1 py-3"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? 'Sold Out' : 'Add to Cart'}
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="btn-sage flex-1 py-3"
            >
              Buy Now
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product)}
              className={`rounded-md border px-5 py-3 transition-colors ${
                wishlisted
                  ? 'border-dusty-pink bg-dusty-pink text-white'
                  : 'border-charcoal/20 bg-white text-charcoal hover:border-dusty-pink'
              }`}
              aria-label="Add to Wishlist"
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* 3 Trust Badges */}
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-charcoal/10 bg-cream p-3.5 text-xs sm:grid-cols-3">
            <div className="flex items-start gap-2">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" />
              <div>
                <p className="font-semibold text-charcoal">
                  Shipping: {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                </p>
                <p className="text-charcoal/65">
                  {freeThreshold > 0 && shippingFee > 0
                    ? `Free over ₹${freeThreshold}`
                    : 'Fast dispatch'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" />
              <div>
                <p className="font-semibold text-charcoal">Flexible Payment</p>
                <p className="text-charcoal/65">COD &amp; UPI Bank Transfer</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark" />
              <div>
                <p className="font-semibold text-charcoal">Carefully Graded</p>
                <p className="text-charcoal/65">Inspected boutique quality</p>
              </div>
            </div>
          </div>

          {/* Collapsible Accordion Sections */}
          <div className="card-boutique divide-y divide-charcoal/10 overflow-hidden">
            {/* 1. Product Specifications (Open by default) */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion('specs')}
                className="flex w-full items-center justify-between bg-cream/60 px-5 py-3.5 text-left transition hover:bg-cream"
              >
                <span className="font-serif text-base font-semibold text-charcoal">
                  Product Specifications
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-charcoal/70 transition-transform duration-200 ${
                    openAccordions.specs ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordions.specs && (
                <div className="grid grid-cols-2 gap-4 px-5 py-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-charcoal/55">Category</p>
                    <p className="font-medium text-charcoal">{product.category?.name || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Brand</p>
                    <p className="font-medium text-charcoal">{product.brand || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Condition</p>
                    <p className="font-medium text-charcoal">{product.condition || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Color</p>
                    <p className="font-medium text-charcoal">{product.color || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Material</p>
                    <p className="font-medium text-charcoal">{product.material || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-charcoal/55">Fit</p>
                    <p className="font-medium text-charcoal">{product.fit || 'Standard'}</p>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Actual Garment Measurements (Collapsed by default) */}
            {(measurementEntries.length > 0 || product.measurements?.notes) && (
              <div>
                <button
                  type="button"
                  onClick={() => toggleAccordion('measurements')}
                  className="flex w-full items-center justify-between bg-cream/40 px-5 py-3.5 text-left transition hover:bg-cream"
                >
                  <span className="flex items-center gap-2 font-serif text-base font-semibold text-charcoal">
                    <Ruler className="h-4 w-4 text-sage-dark" /> Actual Garment Measurements
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-charcoal/70 transition-transform duration-200 ${
                      openAccordions.measurements ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openAccordions.measurements && (
                  <div className="px-5 py-4">
                    <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                      {measurementEntries.map(([key, val]) => (
                        <div key={key} className="rounded-lg bg-cream px-3 py-2">
                          <span className="capitalize text-charcoal/60">{key}: </span>
                          <span className="font-semibold text-charcoal">{val}</span>
                        </div>
                      ))}
                    </div>
                    {product.measurements?.notes && (
                      <p className="mt-2 text-xs text-charcoal/70">{product.measurements.notes}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 3. Imperfections & Inspection Notes (Collapsed by default) */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion('notes')}
                className="flex w-full items-center justify-between bg-cream/40 px-5 py-3.5 text-left transition hover:bg-cream"
              >
                <span className="flex items-center gap-2 font-serif text-base font-semibold text-charcoal">
                  <AlertCircle className="h-4 w-4 text-dusty-pink-dark" /> Imperfections &amp; Inspection Notes
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-charcoal/70 transition-transform duration-200 ${
                    openAccordions.notes ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordions.notes && (
                <div className="px-5 py-4 text-xs leading-relaxed">
                  <p className="text-charcoal/80">{product.defects}</p>
                  <p className="mt-2.5 flex items-center gap-1.5 text-sage-dark">
                    <ShieldCheck className="h-4 w-4" /> Cleaned, steamed, and verified before dispatch.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12 border-t border-charcoal/10 pt-8">
          <h2 className="mb-5 font-serif text-2xl font-bold text-charcoal">
            Related Products
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4 xl:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Compact 3-Item Recently Viewed Products Strip */}
      {recentlyViewed.length > 0 && (
        <section className="mt-10 border-t border-charcoal/10 pt-6">
          <h2 className="mb-3 font-serif text-lg font-bold text-charcoal sm:text-xl">
            Recently Viewed Products
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {recentlyViewed.slice(0, 3).map((item) => {
              const thumb =
                item.images?.find((img) => img.isMain)?.url || item.images?.[0]?.url || '';
              return (
                <div
                  key={item._id}
                  className="flex items-center gap-3 rounded-xl border border-charcoal/10 bg-white p-2.5 shadow-sm transition hover:border-sage/50"
                >
                  <Link
                    to={`/product/${item.slug || item._id}`}
                    className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-stone-100"
                  >
                    {thumb ? (
                      <img
                        src={resolveImageUrl(thumb)}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[10px] text-charcoal/40">
                        No Image
                      </div>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                    <div>
                      <Link
                        to={`/product/${item.slug || item._id}`}
                        className="line-clamp-1 font-serif text-sm font-semibold text-charcoal hover:text-sage-dark"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs font-bold text-charcoal">₹{item.sellingPrice}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/product/${item.slug || item._id}`}
                        className="rounded-md border border-charcoal/20 bg-cream px-2.5 py-1 text-[11px] font-medium text-charcoal hover:border-charcoal"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        disabled={(item.availableStock ?? item.stock ?? 0) <= 0}
                        onClick={() => addToCart(item, item.sizes?.[0] || 'Free Size', 1)}
                        className="rounded-md bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-stone-800 disabled:opacity-45"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/85 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute right-4 top-4 rounded-md bg-white p-2 text-charcoal"
            aria-label="Close zoom"
          >
            <X className="h-5 w-5" />
          </button>
          {imageCount > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-md bg-white p-2.5 text-charcoal shadow"
                aria-label="Previous zoomed image"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md bg-white p-2.5 text-charcoal shadow"
                aria-label="Next zoomed image"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
          <img
            src={resolveImageUrl(selectedImage)}
            alt={product.name}
            className="max-h-[90vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
