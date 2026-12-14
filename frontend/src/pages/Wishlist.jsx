import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { resolveImageUrl } from '../services/api';
import PageBackBar from '../components/common/PageBackBar';

export default function Wishlist() {
  const { isAuthenticated } = useAuth();
  const { wishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Heart className="mx-auto mb-4 h-12 w-12 text-dusty-pink" />
        <h1 className="font-serif text-3xl font-bold text-charcoal">Your Wishlist</h1>
        <p className="mt-2 text-sm text-charcoal/70">
          Sign in to save your favorite curated boutique pieces across devices.
        </p>
        <Link to="/login" className="btn-primary mt-6">
          Sign In to View Wishlist
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-3 md:px-8 md:py-4 lg:px-12">
      <PageBackBar title="Saved Wishlist" badge={`(${wishlist.length})`} />

      {wishlist.length === 0 ? (
        <div className="card-boutique p-12 text-center">
          <p className="text-sm text-charcoal/70">
            You haven&apos;t saved any pieces yet. Tap the heart icon on finds you love!
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Explore Boutique
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 sm:gap-4 xl:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {wishlist.map((product) => {
            const img = product.images?.find((i) => i.isMain) || product.images?.[0];
            return (
              <div key={product._id} className="card-boutique overflow-hidden">
                <Link
                  to={`/product/${product.slug || product._id}`}
                  className="block aspect-[3/4] max-h-[340px] bg-beige/40"
                >
                  {img?.url && (
                    <img
                      src={resolveImageUrl(img.url)}
                      alt={product.name}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </Link>
                <div className="space-y-3 p-4">
                  <div>
                    <Link
                      to={`/product/${product.slug || product._id}`}
                      className="line-clamp-1 font-serif text-base font-semibold text-charcoal"
                    >
                      {product.name}
                    </Link>
                    <p className="text-sm font-semibold text-charcoal">
                      ₹{product.sellingPrice}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={async () => {
                        const ok = await addToCart(product, product.sizes?.[0], 1);
                        if (ok) toggleWishlist(product);
                      }}
                      className="btn-primary flex-1 py-2 text-xs"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {product.stock > 0 ? 'Move to Bag' : 'Sold Out'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      className="rounded-md border border-charcoal/15 p-2 text-charcoal/60 hover:text-dusty-pink-dark"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
