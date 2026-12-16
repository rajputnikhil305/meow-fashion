import { Link } from 'react-router-dom';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';

export default function ProductCard({ product, onQuickView }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const mainImage =
    product.images?.find((img) => img.isMain) || product.images?.[0];
  const imgUrl = resolveImageUrl(mainImage?.url);
  const wishlisted = isWishlisted(product._id);
  const availStock =
    product.availableStock ??
    Math.max(0, (product.stock || 0) - (product.reservedStock || 0));
  const outOfStock = availStock <= 0;
  const hasDiscount =
    product.originalPriceVerified !== false &&
    Number(product.originalPrice) > Number(product.sellingPrice);
  const discountPercent = hasDiscount
    ? product.discountPercent ||
      Math.round(
        ((Number(product.originalPrice) - Number(product.sellingPrice)) /
          Number(product.originalPrice)) *
          100
      )
    : 0;

  return (
    <div className="group card-hover flex h-full flex-col overflow-hidden rounded-lg">
      <div className="relative aspect-[3/4] max-h-[340px] w-full overflow-hidden bg-beige/30">
        <Link
          to={`/product/${product.slug || product._id}`}
          draggable={false}
          className="block h-full w-full"
        >
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={product.name}
              loading="lazy"
              draggable={false}
              className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-charcoal/40">
              No Image
            </div>
          )}
        </Link>

        {/* Top Badges */}
        <div className="absolute left-1.5 top-1.5 flex flex-col gap-1">
          <span className="rounded bg-cream/90 px-1.5 py-0.5 text-[9px] font-medium text-charcoal backdrop-blur-sm shadow-sm sm:text-[10px]">
            {product.condition}
          </span>
          {discountPercent > 0 && (
            <span className="rounded bg-dusty-pink px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-sm sm:text-[10px]">
              {discountPercent}% OFF
            </span>
          )}
          {outOfStock && (
            <span className="rounded bg-charcoal/90 px-1.5 py-0.5 text-[9px] font-medium text-white sm:text-[10px]">
              Sold Out
            </span>
          )}
        </div>

        {/* Wishlist & Quick View */}
        <div className="absolute right-1.5 top-1.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => toggleWishlist(product)}
            className={`flex h-7 w-7 items-center justify-center rounded-md border backdrop-blur-md shadow-sm transition-all duration-300 ${
              wishlisted
                ? 'border-dusty-pink bg-dusty-pink text-white'
                : 'border-charcoal/10 bg-white/80 text-charcoal hover:border-dusty-pink hover:bg-dusty-pink hover:text-white'
            }`}
            aria-label="Toggle wishlist"
          >
            <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-current' : ''}`} />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-charcoal/10 bg-white/80 text-charcoal backdrop-blur-md shadow-sm transition-all duration-300 hover:border-charcoal hover:bg-charcoal hover:text-white"
              aria-label="Quick view"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-2 sm:p-2.5">
        <div>
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-sage-dark">
            {product.brand || product.category?.name || 'Curated Boutique'}
          </p>
          <Link
            to={`/product/${product.slug || product._id}`}
            className="mt-0.5 block truncate font-serif text-xs font-semibold text-charcoal hover:text-sage-dark sm:text-sm"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-1.5 space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-xs font-bold text-charcoal sm:text-sm">
              ₹{product.sellingPrice}
            </span>
            {hasDiscount && (
              <>
                <span className="text-[10px] text-charcoal/45 line-through sm:text-[11px]">
                  ₹{product.originalPrice}
                </span>
                {discountPercent > 0 && (
                  <span className="text-[10px] font-semibold text-dusty-pink-dark">
                    ({discountPercent}% OFF)
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-1 text-[10px] text-charcoal/65">
            <span className="truncate">Size: {(product.sizes || []).join(', ')}</span>
            {!outOfStock && availStock === 1 && (
              <span className="shrink-0 font-semibold text-dusty-pink-dark">1 LEFT</span>
            )}
          </div>

          {!outOfStock ? (
            <button
              type="button"
              onClick={() => addToCart(product, product.sizes?.[0], 1)}
              className="flex w-full items-center justify-center gap-1 rounded-md border border-charcoal bg-charcoal/95 px-2 py-1.5 text-[11px] font-medium text-white backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-sage-dark hover:bg-sage-dark/95 hover:shadow-sm"
            >
              <ShoppingBag className="h-3 w-3 shrink-0" />
              <span className="truncate">Add ({product.sizes?.[0] || 'Free'})</span>
            </button>
          ) : (
            <Link
              to={`/product/${product.slug || product._id}`}
              className="glass-option flex w-full items-center justify-center px-2 py-1.5 text-[11px] font-medium text-charcoal/75"
            >
              View Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
