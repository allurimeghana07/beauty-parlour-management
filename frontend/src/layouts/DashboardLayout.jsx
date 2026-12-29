import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LogOut,
  Menu,
  X,
  ArrowLeft,
  LayoutDashboard,
  CalendarDays,
  Scissors,
  Users,
  UserCheck,
  BarChart3,
  Tag,
  MessageSquareHeart,
  Clock,
  Settings,
  UserCircle,
  Bell,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSalon } from '../context/SalonContext';

const ROLE_MENUS = {
  customer: [
    { label: 'Overview', to: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'My Appointments', to: '/customer/appointments', icon: CalendarDays },
    { label: 'Book New Visit', to: '/book', icon: Sparkles },
    { label: 'My Profile', to: '/customer/profile', icon: UserCircle },
    { label: 'Offers & Deals', to: '/offers', icon: Tag },
  ],
  beautician: [
    { label: 'My Workspace', to: '/beautician/dashboard', icon: LayoutDashboard },
    { label: 'Availability', to: '/beautician/availability', icon: Clock },
  ],
  admin: [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Appointments', to: '/admin/appointments', icon: CalendarDays },
    { label: 'Services', to: '/admin/services', icon: Scissors },
    { label: 'Customers', to: '/admin/customers', icon: Users },
    { label: 'Beauticians', to: '/admin/beauticians', icon: UserCheck },
    { label: 'Schedules & Slots', to: '/admin/schedules', icon: Clock },
    { label: 'Offers & Coupons', to: '/admin/offers', icon: Tag },
    { label: 'Reviews', to: '/admin/reviews', icon: MessageSquareHeart },
    { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
    { label: 'Salon Settings', to: '/admin/settings', icon: Settings },
  ],
};

export default function DashboardLayout({ title, subtitle, children, actions }) {
  const { user, logout } = useAuth();
  const { salonInfo } = useSalon();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || 'customer';
  const menu = ROLE_MENUS[role] || ROLE_MENUS.customer;
  const roleLabel =
    role === 'admin' ? 'Admin Portal' : role === 'beautician' ? 'Beautician Hub' : 'Member Lounge';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="px-6 py-6 border-b border-sand/70">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rosegold-400/50 bg-blush-50 text-rosegold-600">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-none">
            <span className="block font-serif text-xl font-semibold text-espresso-900">
              {salonInfo.salon_name}
            </span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-rosegold-600 mt-1">
              {roleLabel}
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {menu.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-rosegold-500 text-white shadow-glow'
                    : 'text-espresso-700 hover:bg-blush-50 hover:text-espresso-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sand/70 p-4 space-y-2">
        <div className="flex items-center gap-3 rounded-xl bg-cream-100 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rosegold-500/15 font-serif text-base font-semibold text-rosegold-700">
            {(user?.full_name || 'U')[0]}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-espresso-900">{user?.full_name}</p>
            <p className="truncate text-[11px] text-espresso-500">{user?.email}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-sand bg-white py-2 text-xs font-medium text-espresso-700 hover:bg-cream-100 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Site
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-cream-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-sand/80 bg-white sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-espresso-900/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white shadow-2xl h-full z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-cream-100 text-espresso-700"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-sand/80 bg-cream-50/90 backdrop-blur-md px-4 sm:px-8 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-sand bg-white text-espresso-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif text-2xl sm:text-3xl font-medium text-espresso-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-espresso-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {actions}
            {role === 'customer' && (
              <Link
                to="/customer/dashboard"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-espresso-600 hover:border-rosegold-400"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
