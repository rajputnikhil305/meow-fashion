import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Shirt,
  PlusCircle,
  Tags,
  ShoppingBag,
  Users,
  Boxes,
  TicketPercent,
  Settings,
  Mail,
  LogOut,
  ExternalLink,
  Menu,
  X,
  MessageCircle,
  Image,
  BookOpen,
  Star,
  LayoutTemplate,
  ShieldCheck,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/kriti/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/kriti/admin/products', label: 'All Products', icon: Shirt, end: true },
  { to: '/kriti/admin/products/new', label: 'Add Product', icon: PlusCircle },
  { to: '/kriti/admin/categories', label: 'Categories', icon: Tags },
  { to: '/kriti/admin/whatsapp-orders', label: 'WhatsApp Orders', icon: MessageCircle },
  { to: '/kriti/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/kriti/admin/customers', label: 'Customers', icon: Users },
  { to: '/kriti/admin/coupons', label: 'Coupons', icon: TicketPercent },
  { to: '/kriti/admin/hero-slider', label: 'Hero Slider', icon: Image },
  { to: '/kriti/admin/campaign-poster', label: 'Campaign Poster', icon: LayoutTemplate },
  { to: '/kriti/admin/journal', label: 'Fashion Journal', icon: BookOpen },
  { to: '/kriti/admin/reviews', label: 'Reviews', icon: Star },
  { to: '/kriti/admin/inquiries', label: 'Inquiries & List', icon: Mail },
  { to: '/kriti/admin/settings', label: 'Store Settings', icon: Settings },
  { to: '/kriti/admin/security', label: 'Admin Security', icon: ShieldCheck },
];

export default function AdminLayout() {
  const { adminUser, logoutAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/kriti/admin', { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-charcoal text-white shadow-sm'
        : 'text-charcoal/80 hover:bg-beige/70 hover:text-charcoal'
    }`;

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center gap-3 border-b border-charcoal/10 pb-4">
          <BrandLogo className="h-12 w-auto" showTextFallback={false} />
          <div className="leading-tight">
            <p className="font-serif text-sm font-bold text-charcoal">
              THE MEOW FASHION
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-sage-dark">
              Admin Panel
            </p>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={linkClass}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-charcoal/10 pt-4">
        <Link
          to="/"
          target="_blank"
          className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-sage-dark hover:bg-beige/50"
        >
          <ExternalLink className="h-4 w-4" /> View Live Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-dusty-pink-dark hover:bg-dusty-pink/15"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-cream text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-charcoal/10 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex bg-charcoal/40 lg:hidden">
          <div className="h-full w-64 bg-white shadow-xl">
            <div className="flex justify-end p-2">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="rounded-lg p-1.5 text-charcoal hover:bg-beige"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-charcoal/10 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-charcoal hover:bg-beige lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="font-serif text-lg font-semibold text-charcoal">
              Boutique Management
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden text-charcoal/65 sm:inline">
              Signed in as <strong>{adminUser?.name || 'Admin'}</strong>
            </span>
            <Link
              to="/kriti/admin/products/new"
              className="btn-primary px-4 py-2 text-xs"
            >
              + Add Product
            </Link>
          </div>
        </header>

        <main className="w-full flex-1 p-4 md:px-8 md:py-6 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
