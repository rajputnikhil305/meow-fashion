import { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const [products, setProducts] = useState([]);

  const fetchWishlist = async () => {
    if (!isAuthenticated) {
      setProducts([]);
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setProducts(data.products || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchWishlist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?._id]);

  const isWishlisted = (productId) =>
    products.some((p) => String(p._id) === String(productId));

  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      toast('Please sign in to save items to your wishlist.');
      return false;
    }
    try {
      const { data } = await api.post(`/wishlist/toggle/${product._id}`);
      setProducts(data.products || []);
      toast.success(data.message);
      return true;
    } catch (err) {
      toast.error(err.message || 'Could not update wishlist');
      return false;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist: products,
        wishlistCount: products.length,
        isWishlisted,
        toggleWishlist,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
