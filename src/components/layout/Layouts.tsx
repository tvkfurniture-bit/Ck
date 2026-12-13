import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Boxes,
  ChefHat,
  ClipboardList,
  Database,
  Flame,
  HeartHandshake,
  HelpCircle,
  Instagram,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PackageCheck,
  ReceiptIndianRupee,
  Settings,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Truck,
  User,
  Users,
  Utensils,
  X
} from 'lucide-react';
import {
  APP_META,
  APP_ROUTE_ROLES,
  formatDateTime,
  getGasApiUrl,
  ROLE_DEFAULT_HOME
} from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { AppNotification, UserRole } from '../../types/domain';
import { Badge, Button, InputField, Modal } from '../ui/Primitives';
import { BrandMark } from '../ui/VisualAssets';

// ============================================================================
// BACKEND CONNECTION & FIRST-RUN OWNER BOOTSTRAP MODAL
// ============================================================================
export const BackendSetupModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { configureBackendUrl, hasOwner, refreshSession, showToast } = useAuth();
  const [gasUrl, setGasUrl] = useState(getGasApiUrl());
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPass, setOwnerPass] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setGasUrl(getGasApiUrl());
  }, [open]);

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gasUrl.trim().startsWith('https://script.google.com/')) {
      showToast('warning', 'Invalid URL', 'Please enter a valid Google Apps Script Web App URL.');
      return;
    }
    setBusy(true);
    try {
      await configureBackendUrl(gasUrl.trim());
      await apiClient.initSystem();
      await refreshSession();
      showToast('success', 'Connected', 'Google Apps Script backend and 25-tab Sheet DB verified.');
    } catch (err) {
      showToast('error', 'Connection Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleBootstrapOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.bootstrapOwner({
        name: ownerName,
        email: ownerEmail,
        phone: ownerPhone,
        password: ownerPass
      });
      await refreshSession();
      showToast('success', 'Owner Account Created', 'You can now sign in with your Owner credentials.');
      onClose();
    } catch (err) {
      showToast('error', 'Bootstrap Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Backend Connection & Initial Setup" maxWidth="md">
      <div className="space-y-6">
        <form onSubmit={handleSaveUrl} className="space-y-3">
          <InputField
            label="Google Apps Script Web App URL"
            value={gasUrl}
            onChange={(e) => setGasUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/AKfycb.../exec"
            hint="Deploy Code.gs as Web App (Execute as: Me, Access: Anyone) and paste the /exec URL."
          />
          <Button type="submit" loading={busy} icon={<Database className="w-4 h-4" />}>
            Connect &amp; Initialize 25-Tab Sheet
          </Button>
        </form>

        {hasOwner === false && (
          <form
            onSubmit={handleBootstrapOwner}
            className="pt-5 border-t border-slate-200 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">First-Run Owner Account Setup</h4>
              <Badge tone="amber">One-Time Only</Badge>
            </div>
            <p className="text-xs text-slate-500">
              No Owner account exists yet. Create the primary administrator account below (this locks permanently once created).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField
                label="Owner Full Name"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
              />
              <InputField
                label="Phone Number"
                required
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField
                label="Owner Email"
                type="email"
                required
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
              />
              <InputField
                label="Password (min 8 chars)"
                type="password"
                minLength={8}
                required
                value={ownerPass}
                onChange={(e) => setOwnerPass(e.target.value)}
              />
            </div>
            <Button type="submit" variant="kitchen" loading={busy}>
              Create Owner Account
            </Button>
          </form>
        )}
      </div>
    </Modal>
  );
};

// ============================================================================
// PUBLIC STOREFRONT LAYOUT (Menuland Warm Editorial + Clean Footer)
// ============================================================================
export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, cartCount, publicSettings, backendConfigured, hasOwner } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/menu', label: 'Order Menu' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/catering', label: 'Bulk & Catering' },
    { to: '/track', label: 'Track Order' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Support' }
  ];

  const socialEntries = [
    { name: 'Instagram', url: publicSettings.social_links?.instagram },
    { name: 'Facebook', url: publicSettings.social_links?.facebook },
    { name: 'X', url: publicSettings.social_links?.x },
    { name: 'YouTube', url: publicSettings.social_links?.youtube }
  ].filter((s) => Boolean(s.url && s.url.trim()));

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Unconfigured Banner */}
      {(!backendConfigured || hasOwner === false) && (
        <div className="bg-slate-900 text-white text-xs py-2 px-4 flex flex-wrap items-center justify-center gap-3">
          <span>
            {!backendConfigured
              ? 'Backend not linked yet: connect your Google Apps Script Web App URL to enable live orders & ERP.'
              : 'Database connected! Complete one-time Owner account setup.'}
          </span>
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-brand-500 hover:bg-brand-600 font-semibold text-white"
          >
            Open Setup
          </button>
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <div>
              <span className="font-display font-extrabold text-base text-slate-900 block leading-none">
                {publicSettings.business_name || APP_META.name}
              </span>
              <span className="text-[10px] font-medium text-slate-500">
                Cloud Kitchen 360°
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navLinks.map((lnk) => (
              <NavLink
                key={lnk.to}
                to={lnk.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`
                }
              >
                {lnk.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="relative inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-cream-100 hover:bg-cream-200 text-slate-800 text-sm font-semibold border border-amber-200/70 transition"
              aria-label="Open order cart"
            >
              <ShoppingBag className="w-4 h-4 text-brand-600" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-500 text-white text-[11px] font-bold inline-flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              <Button
                size="sm"
                onClick={() => navigate(ROLE_DEFAULT_HOME[user.role])}
                icon={<LayoutDashboard className="w-4 h-4" />}
              >
                <span className="hidden sm:inline">Dashboard</span>
                <span className="sm:hidden">Portal</span>
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate('/login')}
                icon={<LogIn className="w-4 h-4" />}
              >
                Sign In
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
            {navLinks.map((lnk) => (
              <NavLink
                key={lnk.to}
                to={lnk.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                    isActive ? 'bg-brand-50 text-brand-700 font-semibold' : 'text-slate-700'
                  }`
                }
              >
                {lnk.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSetupOpen(true);
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50"
            >
              Backend Connection Settings
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Comprehensive Footer */}
      <footer className="bg-obsidian-950 text-slate-300 border-t border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <BrandMark />
              <span className="font-display font-bold text-white text-base">
                {publicSettings.business_name || APP_META.name}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {publicSettings.tagline}
            </p>
            <p className="text-[11px] text-slate-500">
              Hours: {publicSettings.opening_time} – {publicSettings.closing_time} • FSSAI:{' '}
              {publicSettings.fssai_number}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Ordering &amp; Dining
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/menu" className="hover:text-white">Online Menu</Link></li>
              <li><Link to="/track" className="hover:text-white">Track Live Order</Link></li>
              <li><Link to="/catering" className="hover:text-white">Bulk &amp; Corporate Meals</Link></li>
              <li><Link to="/register" className="hover:text-white">Loyalty &amp; Referrals</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Platform &amp; Help
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/about" className="hover:text-white">Hygiene &amp; Kitchen Story</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact &amp; Support</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => setSetupOpen(true)}
                  className="text-brand-400 hover:text-brand-300 text-left"
                >
                  Backend Connection Setup
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              Legal &amp; Social
            </h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link></li>
            </ul>
            {socialEntries.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {socialEntries.map((s) => (
                  <a
                    key={s.name}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-brand-600 text-xs font-medium text-white inline-flex items-center gap-1.5 transition"
                  >
                    <Instagram className="w-3.5 h-3.5" />
                    {s.name}
                  </a>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">
                Social links configurable in Owner Admin Settings.
              </p>
            )}
          </div>
        </div>
        <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {publicSettings.business_name || APP_META.name}. Powered by
          Cloud Kitchen 360°.
        </div>
      </footer>

      <BackendSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
};

// ============================================================================
// AUTHENTICATED APP / ERP / CUSTOMER PORTAL SHELL (Chili POS & D.CC Style)
// ============================================================================
interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles?: UserRole[];
}

export const AppShellLayout: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => {
  const { user, logoutUser, showToast } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [setupOpen, setSetupOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isCustomer = user?.role === 'CUSTOMER';

  const customerNav: NavItem[] = [
    { to: '/account', label: 'My Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { to: '/menu', label: 'Order Menu', icon: <Utensils className="w-4 h-4" /> },
    { to: '/account/orders', label: 'My Orders & Invoices', icon: <ClipboardList className="w-4 h-4" /> },
    { to: '/account/loyalty', label: 'Loyalty & Referrals', icon: <HeartHandshake className="w-4 h-4" /> },
    { to: '/account/profile', label: 'Profile & Addresses', icon: <User className="w-4 h-4" /> },
    { to: '/account/support', label: 'Support & Feedback', icon: <HelpCircle className="w-4 h-4" /> }
  ];

  const staffNav: NavItem[] = [
    { to: '/app/owner', label: 'Owner Mobile Hub', icon: <Smartphone className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/owner'] },
    { to: '/app/dashboard', label: 'BI & Analytics', icon: <BarChart3 className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/dashboard'] },
    { to: '/app/orders', label: 'Order Hub', icon: <ClipboardList className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/orders'] },
    { to: '/app/kds', label: 'Live KDS / KOT', icon: <Flame className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/kds'] },
    { to: '/app/delivery', label: 'Delivery Dispatch', icon: <Truck className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/delivery'] },
    { to: '/app/recipes', label: 'Menu & Recipes', icon: <ChefHat className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/recipes'] },
    { to: '/app/inventory', label: 'Inventory & Waste', icon: <Boxes className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/inventory'] },
    { to: '/app/procurement', label: 'Procurement & GRN', icon: <PackageCheck className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/procurement'] },
    { to: '/app/finance', label: 'Finance & GST', icon: <ReceiptIndianRupee className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/finance'] },
    { to: '/app/workforce', label: 'Workforce & Shifts', icon: <Users className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/workforce'] },
    { to: '/app/crm', label: 'CRM & Campaigns', icon: <HeartHandshake className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/crm'] },
    { to: '/app/ai-assistant', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/ai-assistant'] },
    { to: '/app/admin', label: 'Admin & Controls', icon: <Settings className="w-4 h-4" />, roles: APP_ROUTE_ROLES['/app/admin'] }
  ].filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const navItems = isCustomer ? customerNav : staffNav;

  const loadNotifications = async () => {
    try {
      const list = await apiClient.listNotifications();
      setNotifications(list);
    } catch {
      // Ignore silent polling errors
    }
  };

  useEffect(() => {
    if (user) void loadNotifications();
  }, [user, location.pathname]);

  const unreadCount = notifications.filter(
    (n) => n.is_read !== true && String(n.is_read).toLowerCase() !== 'true'
  ).length;

  const handleMarkRead = async (id: string) => {
    try {
      await apiClient.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.notif_id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      showToast('error', 'Failed', (err as Error).message);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Desktop & Mobile Slide-over Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <div>
              <p className="font-display font-extrabold text-sm text-slate-900 leading-none">
                {APP_META.name}
              </p>
              <p className="text-[10px] font-medium text-slate-400 mt-0.5">
                {user?.role || 'Workspace'}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-pill font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div className="p-3 border-t border-slate-100 space-y-2">
          <Link
            to="/menu"
            className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-xs font-semibold text-brand-700 border border-amber-200/70"
          >
            <Utensils className="w-3.5 h-3.5" /> Storefront Menu
          </Link>
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
            <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
              {(user?.name || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">{user?.name}</p>
              <p className="text-[10px] text-slate-500 truncate">{user?.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {actions}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {user?.role === 'OWNER' && (
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="hidden sm:inline-flex p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                title="Backend Connection"
                aria-label="Backend Connection"
              >
                <Database className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Quick Bottom Nav */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 flex items-center justify-around px-2 no-print"
        aria-label="Mobile quick navigation"
      >
        {navItems.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold px-2 py-1 rounded-lg ${
                isActive ? 'text-brand-600' : 'text-slate-500'
              }`
            }
          >
            {item.icon}
            <span className="truncate max-w-[68px]">{item.label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>

      {/* Notifications Modal */}
      <Modal
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title={`Notifications (${unreadCount} unread)`}
        maxWidth="md"
      >
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              No notifications yet.
            </p>
          ) : (
            notifications.map((n) => {
              const isRead = n.is_read === true || String(n.is_read).toLowerCase() === 'true';
              return (
                <div
                  key={n.notif_id}
                  className={`p-3.5 rounded-xl border ${
                    isRead ? 'bg-slate-50 border-slate-100' : 'bg-brand-50/40 border-brand-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={
                            n.severity === 'CRITICAL'
                              ? 'red'
                              : n.severity === 'WARNING'
                              ? 'amber'
                              : 'blue'
                          }
                        >
                          {n.severity}
                        </Badge>
                        <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {formatDateTime(n.created_at)}
                      </p>
                    </div>
                    {!isRead && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkRead(n.notif_id)}
                      >
                        Mark Read
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      <BackendSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
};
