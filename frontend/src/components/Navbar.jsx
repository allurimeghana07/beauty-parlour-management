import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, Sparkles, Bell, LogOut, LayoutDashboard, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSalon } from '../context/SalonContext';
import { apiService } from '../services/api';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Specialists', to: '/beauticians' },
  { label: 'Offers', to: '/offers' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { salonInfo } = useSalon();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0);
      return;
    }
    apiService
      .getUnreadCount()
      .then((res) => setUnread(res.data?.unread_count || 0))
      .catch(() => {});
  }, [isAuthenticated]);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'beautician'
      ? '/beautician/dashboard'
      : '/customer/dashboard';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-sand/80 bg-cream-50/95 backdrop-blur-md shadow-soft'
          : 'border-b border-transparent bg-cream-100/80 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rosegold-400/50 bg-blush-50 text-rosegold-600 transition-transform duration-300 group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-none">
            <span className="block font-serif text-2xl font-semibold tracking-tight text-espresso-900">
              {salonInfo.salon_name}
            </span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.26em] text-rosegold-600 mt-0.5">
              Beauty &amp; Spa
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                  isActive ? 'text-rosegold-600' : 'text-espresso-700 hover:text-rosegold-600'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to={user?.role === 'customer' ? '/customer/dashboard' : dashboardPath}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-espresso-700 hover:border-rosegold-400 hover:text-rosegold-600 transition-colors"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rosegold-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold text-espresso-800 hover:border-rosegold-400 transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-rosegold-500" />
                {user?.role === 'admin'
                  ? 'Admin Portal'
                  : user?.role === 'beautician'
                  ? 'Stylist Hub'
                  : user?.full_name?.split(' ')[0]}
              </Link>
              <button
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-espresso-500 hover:border-rose-300 hover:text-rose-600 transition-colors"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso-700 hover:text-rosegold-600 px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
          )}
          <Link to="/book" className="btn-primary py-2.5 px-5 text-xs uppercase tracking-[0.12em]">
            <Calendar className="h-3.5 w-3.5" />
            Book Now
          </Link>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-white text-espresso-800"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-sand bg-cream-50 px-5 pb-6 pt-4 animate-fade-in">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blush-50 text-rosegold-700'
                      : 'text-espresso-700 hover:bg-cream-200'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2.5 border-t border-sand pt-4">
            <Link to="/book" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
              Book Appointment
            </Link>
            {isAuthenticated ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Open Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="btn-ghost w-full text-rose-700 hover:bg-rose-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary w-full"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-dark w-full"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
