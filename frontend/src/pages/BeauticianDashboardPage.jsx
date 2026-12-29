import { useState, useEffect, useCallback } from 'react';
import { Calendar, CheckCircle2, Clock, Star, PlayCircle, IndianRupee } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, Modal, StatCard, StatusBadge } from '../components/UI';

export default function BeauticianDashboardPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteText, setNoteText] = useState('');

  const load = useCallback(async () => {
    try {
      const { data: res } = await apiService.getBeauticianDashboard();
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateProgress = async (id, status, notes = null) => {
    try {
      await apiService.updateAppointmentStatus(id, {
        status,
        beautician_notes: notes !== null ? notes : undefined,
      });
      toast.success(`Status updated to ${status.replace('_', ' ')}.`);
      setNoteTarget(null);
      setNoteText('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading || !data) {
    return (
      <DashboardLayout title="Stylist Workspace">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  const s = data.stats;

  return (
    <DashboardLayout
      title={`Hello, ${data.profile.full_name.split(' ')[0]}`}
      subtitle={data.profile.specialty}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Calendar} label="Today's Schedule" value={s.today_appointments} subtext={`${s.upcoming_appointments} upcoming`} />
        <StatCard icon={Clock} label="Pending" value={s.pending_appointments} accent="champagne" />
        <StatCard icon={Star} label="Rating" value={`${s.average_rating.toFixed(1)} ★`} subtext={`${s.total_reviews} client reviews`} accent="rose" />
        <StatCard icon={IndianRupee} label="Est. Earnings" value={formatCurrency(s.estimated_earnings)} subtext={`${s.completed_appointments} completed`} accent="emerald" />
      </div>

      {/* Today's Schedule */}
      <div className="mt-7 luxury-card p-6">
        <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Today’s Appointments</h2>
        {data.today_schedule.length === 0 ? (
          <p className="text-sm text-espresso-500 py-8 text-center">No appointments scheduled for today.</p>
        ) : (
          <div className="space-y-3">
            {data.today_schedule.map((a) => (
              <div key={a.id} className="rounded-2xl border border-sand bg-cream-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-xl font-medium text-espresso-900">{a.service_name}</span>
                    <StatusBadge status={a.status} />
                  </div>
                  <p className="text-sm text-espresso-600 mt-1">
                    <strong>{a.slot_label}</strong> · Client: {a.customer_name} ({a.customer_phone || a.customer_email})
                  </p>
                  {a.notes && <p className="text-xs italic text-espresso-500 mt-1">Note: {a.notes}</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  {a.status === 'pending' && (
                    <button onClick={() => updateProgress(a.id, 'confirmed')} className="btn-secondary py-1.5 px-4 text-xs">
                      Confirm
                    </button>
                  )}
                  {a.status === 'confirmed' && (
                    <button onClick={() => updateProgress(a.id, 'in_progress')} className="inline-flex items-center gap-1 rounded-full bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white">
                      <PlayCircle className="h-3.5 w-3.5" /> Start
                    </button>
                  )}
                  {['confirmed', 'in_progress'].includes(a.status) && (
                    <button
                      onClick={() => { setNoteTarget(a); setNoteText(a.beautician_notes || ''); }}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* History */}
      <div className="mt-7 luxury-card p-6">
        <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Assigned History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
                <th className="py-3 pr-4">Booking</th>
                <th className="py-3 pr-4">Client</th>
                <th className="py-3 pr-4">Service</th>
                <th className="py-3 pr-4">Date &amp; Time</th>
                <th className="py-3 pr-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {data.history.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 pr-4 font-mono text-xs">{a.booking_code}</td>
                  <td className="py-3 pr-4 font-medium text-espresso-900">{a.customer_name}</td>
                  <td className="py-3 pr-4 text-xs">{a.service_name}</td>
                  <td className="py-3 pr-4 text-xs">{formatDate(a.appointment_date)} · {a.slot_label}</td>
                  <td className="py-3"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(noteTarget)} onClose={() => setNoteTarget(null)} title="Complete Appointment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProgress(noteTarget.id, 'completed', noteText);
          }}
          className="space-y-4"
        >
          <p className="text-sm text-espresso-600">
            Mark <strong>{noteTarget?.service_name}</strong> for {noteTarget?.customer_name} as completed.
          </p>
          <div>
            <label className="luxury-label">Aftercare / Stylist Notes (Optional)</label>
            <textarea
              rows={3}
              className="luxury-input resize-none"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Products used, follow-up recommendation..."
            />
          </div>
          <button type="submit" className="btn-primary w-full">Mark Completed</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
