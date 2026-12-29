import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@lumiere.com', pass: 'Customer@123' },
  { label: 'Beautician', email: 'ananya@lumiere.com', pass: 'Beauty@123' },
  { label: 'Admin', email: 'admin@lumiere.com', pass: 'Admin@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(form);
      toast.success(`Welcome back, ${data.user.full_name.split(' ')[0]}!`);
      const from = location.state?.from;
      if (from && data.user.role === 'customer') {
        navigate(from, { replace: true });
      } else if (data.user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else if (data.user.role === 'beautician') {
        navigate('/beautician/dashboard', { replace: true });
      } else {
        navigate(from || '/customer/dashboard', { replace: true });
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-cream-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 luxury-card overflow-hidden p-0">
        {/* Visual Side */}
        <div className="hidden lg:block lg:col-span-5 relative bg-espresso-900">
          <img
            src="/images/hero-salon.jpg"
            alt="Lumière Atelier"
            className="h-full w-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso-900/90 via-espresso-900/35 to-transparent flex flex-col justify-end p-9 text-cream-50">
            <Sparkles className="h-6 w-6 text-champagne-400 mb-3" />
            <h2 className="font-serif text-4xl font-medium leading-tight">
              Welcome back to your sanctuary.
            </h2>
            <p className="mt-2 text-sm text-cream-200/85">
              Sign in to manage appointments, explore exclusive rewards, or access your specialist workspace.
            </p>
          </div>
        </div>

        {/* Form Side */}
        <div className="lg:col-span-7 p-7 sm:p-11 flex flex-col justify-center">
          <div className="mb-7">
            <p className="section-eyebrow mb-2">Sign In</p>
            <h1 className="font-serif text-4xl font-medium text-espresso-900">Access Your Account</h1>
            <p className="mt-1.5 text-sm text-espresso-500">
              Customer, Beautician &amp; Admin unified secure login.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="luxury-label">Email Address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="luxury-input"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="luxury-label">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="luxury-input pr-11"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-espresso-400 hover:text-espresso-700"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? 'Signing In...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-7 rounded-2xl border border-sand bg-cream-50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso-500 mb-2.5">
              Quick Demo Access (Click to Autofill)
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => setForm({ email: acc.email, password: acc.pass })}
                  className="rounded-full border border-rosegold-400/50 bg-white px-3.5 py-1.5 text-xs font-semibold text-espresso-800 hover:bg-blush-50 hover:border-rosegold-500 transition-colors"
                >
                  {acc.label}: {acc.email}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-espresso-500">
            New to Lumière Atelier?{' '}
            <Link to="/register" className="font-semibold text-rosegold-600 hover:underline">
              Create a Client Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
