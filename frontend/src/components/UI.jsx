import { Navigate, useLocation } from 'react-router-dom';
import { Sparkles, Star, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoadingSpinner({ label = 'Curating your experience...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-2 border-blush-200 border-t-rosegold-500 animate-spin" />
        <Sparkles className="h-5 w-5 text-rosegold-500" />
      </div>
      <p className="text-sm font-medium tracking-wide text-espresso-500">{label}</p>
    </div>
  );
}

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200/80',
  confirmed: 'bg-blush-50 text-rosegold-700 border-blush-200',
  in_progress: 'bg-sky-50 text-sky-800 border-sky-200',
  completed: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  cancelled: 'bg-stone-100 text-stone-600 border-stone-200',
};

export function StatusBadge({ status }) {
  const key = (status || 'pending').toLowerCase();
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${
        STATUS_STYLES[key] || STATUS_STYLES.pending
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-75" />
      {label}
    </span>
  );
}

const PAYMENT_STYLES = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
  pending: 'bg-amber-50 text-amber-800 border-amber-200/80',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
};

export function PaymentBadge({ status }) {
  const key = (status || 'pending').toLowerCase();
  const label = key.replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
        PAYMENT_STYLES[key] || PAYMENT_STYLES.pending
      }`}
    >
      {label}
    </span>
  );
}

export function RatingStars({ rating = 5, size = 'sm', showValue = false }) {
  const r = Number(rating || 0);
  const iconClass = size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${iconClass} ${
            i <= Math.round(r)
              ? 'fill-champagne-500 text-champagne-500'
              : 'fill-transparent text-sand'
          }`}
        />
      ))}
      {showValue && (
        <span className="ml-1 text-xs font-semibold text-espresso-700">{r.toFixed(1)}</span>
      )}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className = '' }) {
  return (
    <div
      className={`max-w-2xl ${align === 'center' ? 'mx-auto text-center' : 'text-left'} ${className}`}
    >
      {eyebrow && (
        <p className={`section-eyebrow mb-3 ${align === 'center' ? 'justify-center' : ''}`}>
          <span className="h-px w-6 bg-rosegold-400" />
          {eyebrow}
          {align === 'center' && <span className="h-px w-6 bg-rosegold-400" />}
        </p>
      )}
      <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-tight text-espresso-900 leading-[1.12]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-sm sm:text-base text-espresso-500 leading-relaxed">{subtitle}</p>
      )}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, subtext, accent = 'rose' }) {
  const accentMap = {
    rose: 'bg-blush-50 text-rosegold-600 border-blush-200/70',
    champagne: 'bg-cream-200 text-champagne-500 border-sand',
    espresso: 'bg-espresso-800 text-cream-50 border-espresso-800',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  };
  return (
    <div className="luxury-card p-5 sm:p-6 hover:shadow-card hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-espresso-500">
            {label}
          </p>
          <p className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-espresso-900">
            {value}
          </p>
          {subtext && <p className="mt-1.5 text-xs text-espresso-500">{subtext}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
              accentMap[accent] || accentMap.rose
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Sparkles, title, description, action }) {
  return (
    <div className="luxury-card flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush-50 text-rosegold-500 border border-blush-200">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-serif text-2xl font-medium text-espresso-900">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm text-espresso-500">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso-900/40 backdrop-blur-sm animate-fade-in">
      <div
        className={`relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-3xl border border-sand bg-white shadow-2xl p-6 sm:p-8 animate-fade-up`}
      >
        <button
          onClick={onClose}
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-cream-100 text-espresso-600 transition-colors hover:bg-blush-100 hover:text-espresso-900"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>
        {title && (
          <div className="mb-6 pr-8">
            <h3 className="font-serif text-2xl sm:text-3xl font-medium text-espresso-900">
              {title}
            </h3>
            {subtitle && <p className="mt-1 text-sm text-espresso-500">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingSpinner />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  if (roles && roles.length > 0 && !roles.includes(user?.role)) {
    const homeByRole = {
      admin: '/admin/dashboard',
      beautician: '/beautician/dashboard',
      customer: '/customer/dashboard',
    };
    return <Navigate to={homeByRole[user?.role] || '/'} replace />;
  }
  return children;
}
