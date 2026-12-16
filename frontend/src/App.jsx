import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { StoreSettingsProvider } from './context/StoreSettingsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ProtectedRoute, AdminRoute } from './routes/ProtectedRoute';
import StoreLayout from './components/common/StoreLayout';
import ScrollToTop from './components/common/ScrollToTop';
import { RouteSeoSync } from './components/common/SeoManager';

// Customer Pages
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import MyAccount from './pages/MyAccount';
import MyOrders from './pages/MyOrders';
import Profile from './pages/Profile';
import About from './pages/About';
import Contact from './pages/Contact';
import PolicyPage from './pages/PolicyPage';
import Journal from './pages/Journal';
import JournalPost from './pages/JournalPost';
import NotFound from './pages/NotFound';

// Admin Pages
import AdminLogin from './admin/AdminLogin';
import AdminLayout from './admin/AdminLayout';
import Dashboard from './admin/Dashboard';
import Products from './admin/Products';
import AddProduct from './admin/AddProduct';
import EditProduct from './admin/EditProduct';
import Categories from './admin/Categories';
import Orders from './admin/Orders';
import Inventory from './admin/Inventory';
import Customers from './admin/Customers';
import Coupons from './admin/Coupons';
import Inquiries from './admin/Inquiries';
import StoreSettings from './admin/StoreSettings';
import HeroSliderAdmin from './admin/HeroSliderAdmin';
import CampaignPosterAdmin from './admin/CampaignPosterAdmin';
import JournalAdmin from './admin/JournalAdmin';
import ReviewsAdmin from './admin/ReviewsAdmin';
import AdminSecurity from './admin/AdminSecurity';

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <RouteSeoSync />
      <StoreSettingsProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: '#292929',
                    color: '#F8F3EA',
                    borderRadius: '8px',
                    fontSize: '13px',
                  },
                }}
              />
              <Routes>
                {/* Public Customer Storefront Routes */}
                <Route
                  path="/"
                  element={
                    <StoreLayout>
                      <Home />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/shop"
                  element={
                    <StoreLayout>
                      <Shop />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/product/:id"
                  element={
                    <StoreLayout>
                      <ProductDetails />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <StoreLayout>
                      <Cart />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <StoreLayout>
                      <Wishlist />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <StoreLayout>
                      <About />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <StoreLayout>
                      <Contact />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/journal"
                  element={
                    <StoreLayout>
                      <Journal />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/journal/:slug"
                  element={
                    <StoreLayout>
                      <JournalPost />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/policies/:type"
                  element={
                    <StoreLayout>
                      <PolicyPage />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/privacy-policy"
                  element={
                    <StoreLayout>
                      <PolicyPage defaultType="privacy" />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/terms-and-conditions"
                  element={
                    <StoreLayout>
                      <PolicyPage defaultType="terms" />
                    </StoreLayout>
                  }
                />

                {/* Standalone Profile Route (Without main navbar, search bar, or footer) */}
                <Route path="/profile" element={<Profile />} />

                {/* Customer Auth Routes */}
                <Route
                  path="/login"
                  element={
                    <StoreLayout>
                      <Login />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <StoreLayout>
                      <Register />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/forgot-password"
                  element={
                    <StoreLayout>
                      <ForgotPassword />
                    </StoreLayout>
                  }
                />
                <Route
                  path="/reset-password/:token"
                  element={
                    <StoreLayout>
                      <ResetPassword />
                    </StoreLayout>
                  }
                />

                {/* Protected Customer Routes */}
                <Route
                  path="/checkout"
                  element={
                    <StoreLayout>
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    </StoreLayout>
                  }
                />
                <Route
                  path="/order-success/:id"
                  element={
                    <StoreLayout>
                      <ProtectedRoute>
                        <OrderSuccess />
                      </ProtectedRoute>
                    </StoreLayout>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <StoreLayout>
                      <ProtectedRoute>
                        <MyAccount />
                      </ProtectedRoute>
                    </StoreLayout>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <StoreLayout>
                      <ProtectedRoute>
                        <MyOrders />
                      </ProtectedRoute>
                    </StoreLayout>
                  }
                />

                {/* Admin Routes (Strictly Separated at /kriti/admin) */}
                <Route
                  path="/kriti/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="products" element={<Products />} />
                  <Route path="products/new" element={<AddProduct />} />
                  <Route path="products/:id/edit" element={<EditProduct />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="orders" element={<Orders />} />
                  <Route path="whatsapp-orders" element={<Orders />} />
                  <Route path="inventory" element={<Inventory />} />
                  <Route path="customers" element={<Customers />} />
                  <Route path="coupons" element={<Coupons />} />
                  <Route path="hero-slider" element={<HeroSliderAdmin />} />
                  <Route path="campaign-poster" element={<CampaignPosterAdmin />} />
                  <Route path="journal" element={<JournalAdmin />} />
                  <Route path="reviews" element={<ReviewsAdmin />} />
                  <Route path="inquiries" element={<Inquiries />} />
                  <Route path="settings" element={<StoreSettings />} />
                  <Route path="security" element={<AdminSecurity />} />
                </Route>

                {/* Custom 404 Page */}
                <Route
                  path="*"
                  element={
                    <StoreLayout>
                      <NotFound />
                    </StoreLayout>
                  }
                />
              </Routes>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </StoreSettingsProvider>
    </BrowserRouter>
  );
}
