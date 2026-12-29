import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Sparkles,
  CheckCircle2,
  Award,
  Bell,
  Wallet,
  ArrowRight,
  CheckCheck,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, PaymentBadge, StatCard, StatusBadge } from '../components/UI';

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [dRes, nRes, pRes] = await Promise.all([
        apiService.getCustomerDashboard(),
        apiService.getNotifications(),
        apiService.getCustomerPayments(),
      ]);
      setData(dRes.data);
      setNotifications(nRes.data || []);
      setPayments(pRes.data || []);
    } catch {
      toast.error('Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const markAllRead = async () => {
    await apiService.markAllNotificationsRead();
    toast.success('All notifications marked read.');
    loadAll();
  };

  if (loading) {
    return (
      <DashboardLayout title="Member Lounge" subtitle="Loading your beauty overview...">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || {};
  const upcoming = data?.upcoming || [];

  return (
    <DashboardLayout
      title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Guest'}`}
      subtitle="Your upcoming appointments, rewards, and notifications."
      actions={
        <Link to="/book" className="btn-primary py-2.5 px-5 text-xs uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" />
          Book Visit
        </Link>
      }
    >
      {/* KPI Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Calendar} label="Upcoming Visits" value={stats.upcoming_appointments || 0} subtext={`${stats.total_appointments || 0} total bookings`} />
        <StatCard icon={CheckCircle2} label="Completed Rituals" value={stats.completed_appointments || 0} accent="emerald" />
        <StatCard icon={Wallet} label="Total Invested" value={formatCurrency(stats.total_spent || 0)} accent="champagne" />
        <StatCard icon={Award} label="Loyalty Points" value={stats.loyalty_points || 0} subtext="Earned on every visit" accent="espresso" />
      </div>

      <div className="mt-8 grid gap-7 lg:grid-cols-12">
        {/* Upcoming Appointments */}
        <div className="lg:col-span-7 luxury-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-2xl font-medium text-espresso-900">Upcoming Appointments</h2>
            <Link to="/customer/appointments" className="text-xs font-semibold text-rosegold-600 hover:underline flex items-center gap-1">
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <div className="rounded-2xl bg-cream-50 border border-sand/70 p-8 text-center">
              <p className="text-sm text-espresso-500">You have no upcoming appointments right now.</p>
              <Link to="/book" className="btn-secondary mt-4 text-xs py-2 px-5">Reserve a Ritual</Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {upcoming.map((appt) => (
                <div key={appt.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sand/80 bg-cream-50/70 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-serif text-xl font-medium text-espresso-900">{appt.service_name}</span>
                      <StatusBadge status={appt.status} />
                    </div>
                    <p className="text-xs text-espresso-500 mt-1">
                      {formatDate(appt.appointment_date)} at <strong>{appt.slot_label}</strong> · with {appt.beautician_name}
                    </p>
                    <p className="text-[11px] font-mono text-espresso-400 mt-0.5">{appt.booking_code}</p>
                  </div>
                  <span className="font-serif text-xl font-semibold text-rosegold-600">
                    {formatCurrency(appt.total_price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="lg:col-span-5 luxury-card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-2">
              <Bell className="h-5 w-5 text-rosegold-500" />
              Notifications
            </h2>
            {notifications.some((n) => !n.is_read) && (
              <button onClick={markAllRead} className="text-xs font-semibold text-rosegold-600 hover:underline flex items-center gap-1">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-espresso-500 py-8 text-center">No notifications yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {notifications.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    n.is_read ? 'border-sand/60 bg-white' : 'border-blush-200 bg-blush-50/50'
                  }`}
                >
                  <p className="font-semibold text-espresso-900 text-xs flex items-center justify-between">
                    <span>{n.title}</span>
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-rosegold-500" />}
                  </p>
                  <p className="text-xs text-espresso-600 mt-1 leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Payment History */}
      <div className="mt-7 luxury-card p-6">
        <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Payment History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
                <th className="py-3 pr-4">Booking ID</th>
                <th className="py-3 pr-4">Service</th>
                <th className="py-3 pr-4">Ref</th>
                <th className="py-3 pr-4">Method</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-mono text-xs">{p.booking_code}</td>
                  <td className="py-3 pr-4 font-medium text-espresso-900">{p.service_name}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-espresso-500">{p.transaction_ref}</td>
                  <td className="py-3 pr-4 capitalize text-xs">{p.payment_method.replace(/_/g, ' ')}</td>
                  <td className="py-3 pr-4 font-semibold">{formatCurrency(p.total_amount)}</td>
                  <td className="py-3"><PaymentBadge status={p.payment_status} /></td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-espresso-500">No payments recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
