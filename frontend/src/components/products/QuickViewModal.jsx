import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [selectedSize, setSelectedSize] = useState(product?.sizes?.[0] || 'Free Size');
  const [imgIdx, setImgIdx] = useState(0);

  if (!product) return null;

  const images = product.images || [];
  const imgUrl = resolveImageUrl(images[imgIdx]?.url || images[0]?.url);
  const wishlisted = isWishlisted(product._id);
  const availStock =
    product.availableStock ??
    Math.max(0, (product.stock || 0) - (product.reservedStock || 0));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-xl bg-cream shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 rounded-md bg-white p-2 text-charcoal shadow hover:bg-beige"
          aria-label="Close quick view"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative aspect-[3/4] max-h-[420px] bg-beige/30 md:h-full md:max-h-none">
          {imgUrl && (
            <img
              src={imgUrl}
              alt={product.name}
              className="h-full w-full object-contain"
            />
          )}
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setImgIdx((prev) => (prev - 1 + images.length) % images.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md bg-white/90 p-1.5 text-charcoal shadow"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setImgIdx((prev) => (prev + 1) % images.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-white/90 p-1.5 text-charcoal shadow"
                aria-label="Next image"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <span className="absolute bottom-2 left-2 rounded bg-charcoal/75 px-2 py-0.5 text-[10px] font-medium text-white">
                {imgIdx + 1} / {images.length}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-col justify-between p-5 sm:p-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-sage/15 px-2.5 py-1 font-medium text-sage-dark">
                Condition: {product.condition}
              </span>
              {availStock === 1 && (
                <span className="rounded bg-dusty-pink/20 px-2.5 py-1 font-medium text-dusty-pink-dark">
                  Single-piece item
                </span>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-widest text-charcoal/60">
                {product.brand}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-charcoal">
                {product.name}
              </h3>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-charcoal">
                ₹{product.sellingPrice}
              </span>
              {product.originalPriceVerified !== false &&
                Number(product.originalPrice) > Number(product.sellingPrice) && (
                  <>
                    <span className="text-sm text-charcoal/45 line-through">
                      ₹{product.originalPrice}
                    </span>
                    <span className="text-xs font-semibold text-dusty-pink-dark">
                      {product.discountPercent ||
                        Math.round(
                          ((Number(product.originalPrice) - Number(product.sellingPrice)) /
                            Number(product.originalPrice)) *
                            100
                        )}
                      % OFF
                    </span>
                  </>
                )}
            </div>

            <p className="line-clamp-3 text-sm leading-relaxed text-charcoal/80">
              {product.description}
            </p>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-charcoal/70">
                Select Size
              </p>
              <div className="flex flex-wrap gap-2">
                {(product.sizes || ['Free Size']).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors ${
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

            {product.defects && (
              <p className="rounded-lg bg-white/80 p-3 text-xs text-charcoal/75">
                <span className="font-semibold text-charcoal">Condition Note:</span>{' '}
                {product.defects}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={availStock <= 0}
                onClick={async () => {
                  const ok = await addToCart(product, selectedSize, 1);
                  if (ok) onClose();
                }}
                className="btn-primary flex-1"
              >
                <ShoppingBag className="h-4 w-4" />
                {availStock > 0 ? 'Add to Bag' : 'Reserved / Sold Out'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`rounded-md border px-4 transition-colors ${
                  wishlisted
                    ? 'border-dusty-pink bg-dusty-pink text-white'
                    : 'border-charcoal/20 bg-white text-charcoal hover:border-dusty-pink'
                }`}
                aria-label="Wishlist"
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <Link
              to={`/product/${product.slug || product._id}`}
              onClick={onClose}
              className="block text-center text-xs font-medium text-sage-dark underline underline-offset-4 hover:text-charcoal"
            >
              View Full Measurements &amp; Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
