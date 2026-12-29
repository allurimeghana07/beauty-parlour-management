import { useState, useEffect, useCallback } from 'react';
import { Trash2, Plus } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/UI';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function BeauticianAvailabilityPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [override, setOverride] = useState({
    specific_date: '',
    start_time: '09:00',
    end_time: '20:00',
    is_working: false,
    notes: 'Personal leave',
  });

  const load = useCallback(async () => {
    try {
      const { data } = await apiService.getMyAvailability();
      setRows(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleDay = async (dayIdx, current) => {
    try {
      await apiService.upsertMyAvailability({
        day_of_week: dayIdx,
        start_time: current ? current.start_time : '09:00:00',
        end_time: current ? current.end_time : '20:00:00',
        is_working: current ? !current.is_working : false,
        notes: current && current.is_working ? 'Day off' : 'Regular shift',
      });
      toast.success(`${DAYS[dayIdx]} schedule updated.`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addOverride = async (e) => {
    e.preventDefault();
    try {
      await apiService.upsertMyAvailability({
        specific_date: override.specific_date,
        start_time: `${override.start_time}:00`,
        end_time: `${override.end_time}:00`,
        is_working: override.is_working,
        notes: override.notes,
      });
      toast.success('Date override saved!');
      setOverride({ specific_date: '', start_time: '09:00', end_time: '20:00', is_working: false, notes: 'Personal leave' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id) => {
    await apiService.deleteMyAvailability(id);
    toast.success('Override removed.');
    load();
  };

  const weeklyRows = rows.filter((r) => r.specific_date === null);
  const dateOverrides = rows.filter((r) => r.specific_date !== null);

  return (
    <DashboardLayout title="Manage Availability" subtitle="Control your weekly shifts and date-specific leave days.">
      {loading ? <LoadingSpinner /> : (
        <div className="grid gap-7 lg:grid-cols-12">
          <div className="lg:col-span-7 luxury-card p-6">
            <h2 className="font-serif text-2xl text-espresso-900 mb-4">Weekly Shift Schedule</h2>
            <div className="space-y-3">
              {DAYS.map((dayName, idx) => {
                const entry = weeklyRows.find((r) => r.day_of_week === idx);
                const working = entry ? entry.is_working : true;
                return (
                  <div key={dayName} className="flex items-center justify-between rounded-xl border border-sand bg-cream-50/70 px-4 py-3">
                    <div>
                      <p className="font-semibold text-sm text-espresso-900">{dayName}</p>
                      <p className="text-xs text-espresso-500">
                        {working ? `${(entry?.start_time || '09:00').slice(0, 5)} – ${(entry?.end_time || '20:00').slice(0, 5)}` : entry?.notes || 'Day off'}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleDay(idx, entry)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold ${working ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-600 border border-stone-200'}`}
                    >
                      {working ? 'Working' : 'Day Off'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="luxury-card p-6">
              <h2 className="font-serif text-2xl text-espresso-900 mb-4">Add Date Override / Leave</h2>
              <form onSubmit={addOverride} className="space-y-3.5">
                <div>
                  <label className="luxury-label">Date</label>
                  <input type="date" required className="luxury-input" value={override.specific_date} onChange={(e) => setOverride({ ...override, specific_date: e.target.value })} />
                </div>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={override.is_working} onChange={(e) => setOverride({ ...override, is_working: e.target.checked })} className="accent-rosegold-500 h-4 w-4" />
                  Available (uncheck for full day leave)
                </label>
                <div>
                  <label className="luxury-label">Note</label>
                  <input className="luxury-input" value={override.notes} onChange={(e) => setOverride({ ...override, notes: e.target.value })} />
                </div>
                <button type="submit" className="btn-primary w-full"><Plus className="h-4 w-4" /> Save Override</button>
              </form>
            </div>

            {dateOverrides.length > 0 && (
              <div className="luxury-card p-6">
                <h3 className="font-serif text-xl text-espresso-900 mb-3">Upcoming Overrides</h3>
                <div className="space-y-2">
                  {dateOverrides.map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-xl bg-cream-50 border border-sand px-3.5 py-2.5 text-sm">
                      <div>
                        <p className="font-semibold text-espresso-900">{formatDate(d.specific_date)}</p>
                        <p className="text-xs text-espresso-500">{d.is_working ? 'Available' : 'Leave'} · {d.notes}</p>
                      </div>
                      <button onClick={() => remove(d.id)} className="text-rose-600 hover:text-rose-800"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
