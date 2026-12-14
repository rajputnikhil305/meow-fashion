import { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useStoreSettings } from './StoreSettingsContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'tmf_guest_cart';

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const { settings } = useStoreSettings();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [shippingCharge, setShippingCharge] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  const computeGuestTotals = (guestItems) => {
    const sub = guestItems.reduce(
      (sum, item) => sum + Number(item.product?.sellingPrice || 0) * item.quantity,
      0
    );
    const shipFee = Number(settings.shippingCharge ?? 31);
    const threshold = Number(settings.freeShippingThreshold ?? 999);
    const shipping = sub === 0 || sub >= threshold ? 0 : shipFee;
    setItems(guestItems);
    setSubtotal(Math.round(sub * 100) / 100);
    setShippingCharge(shipping);
    setTotalAmount(Math.round((sub + shipping) * 100) / 100);
  };

  const fetchServerCart = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      setItems(data.items || []);
      setSubtotal(data.subtotal || 0);
      setShippingCharge(data.shippingCharge || 0);
      setTotalAmount(data.totalAmount || 0);
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        api
          .post('/cart/sync', {
            items: guestItems.map((i) => ({
              productId: i.product?._id,
              size: i.size,
              quantity: i.quantity,
            })),
          })
          .then(({ data }) => {
            localStorage.removeItem(GUEST_CART_KEY);
            setItems(data.items || []);
            setSubtotal(data.subtotal || 0);
            setShippingCharge(data.shippingCharge || 0);
            setTotalAmount(data.totalAmount || 0);
          })
          .catch(() => fetchServerCart());
      } else {
        fetchServerCart();
      }
    } else {
      computeGuestTotals(readGuestCart());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?._id, settings.shippingCharge, settings.freeShippingThreshold]);

  const addToCart = async (product, size, quantity = 1) => {
    const avail = product?.availableStock ?? Math.max(0, (product?.stock || 0) - (product?.reservedStock || 0));
    if (!product || avail <= 0) {
      toast.error('This piece is currently reserved or out of stock.');
      return false;
    }

    const chosenSize = size || product.sizes?.[0] || 'Free Size';

    if (isAuthenticated) {
      try {
        const { data } = await api.post('/cart/add', {
          productId: product._id,
          size: chosenSize,
          quantity,
        });
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setShippingCharge(data.shippingCharge || 0);
        setTotalAmount(data.totalAmount || 0);
        toast.success('Added to your shopping bag');
        return true;
      } catch (err) {
        toast.error(err.message || 'Could not add item to bag');
        return false;
      }
    }

    // Guest localStorage cart
    const guest = readGuestCart();
    const totalQtyForProduct = guest
      .filter((i) => i.product?._id === product._id)
      .reduce((acc, i) => acc + i.quantity, 0);

    if (totalQtyForProduct + quantity > avail) {
      toast.error(`Only ${avail} piece(s) available.`);
      return false;
    }

    const idx = guest.findIndex(
      (i) => i.product?._id === product._id && i.size === chosenSize
    );
    if (idx > -1) {
      guest[idx].quantity += quantity;
    } else {
      guest.push({
        _id: `guest-${product._id}-${chosenSize}`,
        product,
        size: chosenSize,
        quantity,
        availableStock: avail,
      });
    }

    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
    computeGuestTotals(guest);
    toast.success('Added to your shopping bag');
    return true;
  };

  const updateQuantity = async (itemId, quantity) => {
    if (isAuthenticated) {
      try {
        const { data } = await api.put(`/cart/item/${itemId}`, { quantity });
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setShippingCharge(data.shippingCharge || 0);
        setTotalAmount(data.totalAmount || 0);
      } catch (err) {
        toast.error(err.message || 'Failed to update quantity');
      }
      return;
    }

    const guest = readGuestCart();
    const target = guest.find((i) => i._id === itemId);
    if (!target) return;

    if (quantity <= 0) {
      const next = guest.filter((i) => i._id !== itemId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      computeGuestTotals(next);
      return;
    }

    const otherQty = guest
      .filter((i) => i.product?._id === target.product?._id && i._id !== itemId)
      .reduce((acc, i) => acc + i.quantity, 0);

    if (otherQty + quantity > (target.product?.stock || 1)) {
      toast.error(`Only ${target.product?.stock || 1} piece(s) available.`);
      return;
    }

    target.quantity = quantity;
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(guest));
    computeGuestTotals(guest);
  };

  const removeFromCart = async (itemId) => {
    if (isAuthenticated) {
      try {
        const { data } = await api.delete(`/cart/item/${itemId}`);
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setShippingCharge(data.shippingCharge || 0);
        setTotalAmount(data.totalAmount || 0);
        toast.success('Item removed');
      } catch (err) {
        toast.error(err.message);
      }
      return;
    }

    const next = readGuestCart().filter((i) => i._id !== itemId);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
    computeGuestTotals(next);
    toast.success('Item removed');
  };

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        await api.delete('/cart/clear');
      } catch {
        // ignore
      }
    } else {
      localStorage.removeItem(GUEST_CART_KEY);
    }
    setItems([]);
    setSubtotal(0);
    setShippingCharge(0);
    setTotalAmount(0);
  };

  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        shippingCharge,
        totalAmount,
        cartCount,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        refreshCart: fetchServerCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
