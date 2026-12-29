import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
    gender: 'female',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        gender: form.gender,
      });
      toast.success('Account created! Welcome with 100 bonus loyalty points.');
      navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-cream-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-5xl grid lg:grid-cols-12 luxury-card overflow-hidden p-0">
        <div className="hidden lg:block lg:col-span-5 relative bg-espresso-900">
          <img
            src="/images/service-facial.jpg"
            alt="Luxury Spa Experience"
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso-900/90 via-espresso-900/35 to-transparent flex flex-col justify-end p-9 text-cream-50">
            <Sparkles className="h-6 w-6 text-champagne-400 mb-3" />
            <h2 className="font-serif text-4xl font-medium leading-tight">
              Begin your beauty journey.
            </h2>
            <p className="mt-2 text-sm text-cream-200/85">
              Receive 100 welcome loyalty points, instant booking confirmations, and member-only seasonal offers.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-7 sm:p-11">
          <p className="section-eyebrow mb-2">Join Us</p>
          <h1 className="font-serif text-4xl font-medium text-espresso-900 mb-6">
            Create Client Account
          </h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="luxury-label">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="luxury-input"
                  placeholder="Aarohi Reddy"
                />
              </div>
              <div>
                <label className="luxury-label">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="luxury-input"
                  placeholder="+91 98480 00000"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                <label className="luxury-label">Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="luxury-input"
                >
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="luxury-label">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="luxury-input"
                  placeholder="At least 6 characters"
                />
              </div>
              <div>
                <label className="luxury-label">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.confirm_password}
                  onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                  className="luxury-input"
                  placeholder="Repeat password"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 mt-2">
              {loading ? 'Creating Account...' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-espresso-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-rosegold-600 hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
