import { useState, useEffect, useCallback } from 'react';
import { Search, CheckCircle, XCircle, PlayCircle, Award } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, PaymentBadge, StatusBadge } from '../components/UI';

const STATUS_OPTS = ['all', 'pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];

export default function AdminAppointmentsPage() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiService.getAppointments({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search.trim() || undefined,
      });
      setAppointments(data || []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const updateStatus = async (id, status) => {
    try {
      await apiService.updateAppointmentStatus(id, { status });
      toast.success(`Appointment marked ${status.replace('_', ' ')}.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Appointment Management"
      subtitle="Review, confirm, complete, or reject all salon reservations."
    >
      <div className="luxury-card p-5 mb-6 flex flex-col md:flex-row gap-4 justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTS.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                statusFilter === st
                  ? 'bg-rosegold-500 text-white shadow-glow'
                  : 'bg-cream-100 text-espresso-700 border border-sand hover:bg-blush-50'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="relative md:w-72">
          <Search className="h-4 w-4 text-espresso-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, client, service..."
            className="luxury-input pl-10 py-2"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="luxury-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
                <tr>
                  <th className="px-5 py-3.5">Booking</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Service &amp; Stylist</th>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Amount &amp; Payment</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-cream-50/50">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-espresso-800">{a.booking_code}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-espresso-900">{a.customer_name}</p>
                      <p className="text-xs text-espresso-500">{a.customer_phone || a.customer_email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-espresso-900">{a.service_name}</p>
                      <p className="text-xs text-rosegold-600">{a.beautician_name}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-semibold text-espresso-800">{formatDate(a.appointment_date)}</p>
                      <p className="text-espresso-500">{a.slot_label}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-espresso-900">{formatCurrency(a.total_price)}</p>
                      {a.payment && <PaymentBadge status={a.payment.payment_status} />}
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={a.status} /></td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1.5">
                        {a.status === 'pending' && (
                          <button
                            onClick={() => updateStatus(a.id, 'confirmed')}
                            title="Confirm"
                            className="p-2 rounded-lg bg-blush-50 text-rosegold-700 hover:bg-rosegold-500 hover:text-white transition-colors"
                          >
                            <CheckCircle className="h-4 w-4" />
                          </button>
                        )}
                        {a.status === 'confirmed' && (
                          <button
                            onClick={() => updateStatus(a.id, 'in_progress')}
                            title="Start Session"
                            className="p-2 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-600 hover:text-white transition-colors"
                          >
                            <PlayCircle className="h-4 w-4" />
                          </button>
                        )}
                        {['confirmed', 'in_progress'].includes(a.status) && (
                          <button
                            onClick={() => updateStatus(a.id, 'completed')}
                            title="Mark Completed"
                            className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors"
                          >
                            <Award className="h-4 w-4" />
                          </button>
                        )}
                        {!['completed', 'cancelled'].includes(a.status) && (
                          <button
                            onClick={() => updateStatus(a.id, 'cancelled')}
                            title="Reject / Cancel"
                            className="p-2 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {appointments.length === 0 && (
                  <tr><td colSpan={7} className="py-10 text-center text-espresso-500">No appointments match this filter.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
