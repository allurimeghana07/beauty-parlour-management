import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Save, Eye, EyeOff, Power } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSalon } from '../context/SalonContext';
import { LoadingSpinner, Modal, RatingStars } from '../components/UI';

// 1. Admin Customers Management
export function AdminCustomersPage() {
  const toast = useToast();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const { data } = await apiService.getAdminCustomers();
      setCustomers(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (id) => {
    await apiService.toggleCustomerActive(id);
    toast.success('Customer status updated.');
    load();
  };

  return (
    <DashboardLayout title="Customers Directory" subtitle="View client profiles, loyalty points, and booking activity.">
      {loading ? <LoadingSpinner /> : (
        <div className="luxury-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-50 border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
              <tr>
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Phone</th>
                <th className="px-5 py-3.5">Bookings</th>
                <th className="px-5 py-3.5">Total Spent</th>
                <th className="px-5 py-3.5">Loyalty</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-cream-50/50">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-espresso-900">{c.full_name}</p>
                    <p className="text-xs text-espresso-500">{c.email}</p>
                  </td>
                  <td className="px-5 py-4 text-xs">{c.phone || '—'}</td>
                  <td className="px-5 py-4 font-medium">{c.total_appointments}</td>
                  <td className="px-5 py-4 font-semibold">{formatCurrency(c.total_spent)}</td>
                  <td className="px-5 py-4 text-rosegold-600 font-semibold">{c.loyalty_points} pts</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button onClick={() => toggle(c.id)} className="btn-ghost text-xs py-1.5 px-3 border border-sand">
                      <Power className="h-3.5 w-3.5" /> {c.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}

// 2. Admin Beauticians Management
export function AdminBeauticiansPage() {
  const toast = useToast();
  const [beauticians, setBeauticians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', specialty: '', bio: '', experience_years: 3, commission_rate: 25,
  });

  const load = useCallback(async () => {
    try {
      const { data } = await apiService.getBeauticians({ include_unavailable: true });
      setBeauticians(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiService.createBeautician({
        ...form,
        experience_years: Number(form.experience_years),
        commission_rate: Number(form.commission_rate),
      });
      toast.success('Beautician added!');
      setModalOpen(false);
      setForm({ full_name: '', email: '', phone: '', password: '', specialty: '', bio: '', experience_years: 3, commission_rate: 25 });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleAvail = async (b) => {
    await apiService.updateBeautician(b.id, { is_available: !b.is_available });
    toast.success(`${b.full_name} marked ${!b.is_available ? 'available' : 'unavailable'}.`);
    load();
  };

  return (
    <DashboardLayout
      title="Beauticians & Stylists"
      subtitle="Manage your specialist team, availability, and commission rates."
      actions={
        <button onClick={() => setModalOpen(true)} className="btn-primary py-2 px-5 text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" /> Add Specialist
        </button>
      }
    >
      {loading ? <LoadingSpinner /> : (
        <div className="grid gap-5 md:grid-cols-2">
          {beauticians.map((b) => (
            <div key={b.id} className="luxury-card p-6 flex items-start gap-4">
              <img src={b.avatar_url || '/images/service-hair.jpg'} alt={b.full_name} className="h-20 w-20 rounded-2xl object-cover border border-sand shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-2xl font-medium text-espresso-900">{b.full_name}</h3>
                    <p className="text-xs font-semibold text-rosegold-600">{b.specialty}</p>
                  </div>
                  <RatingStars rating={b.rating} showValue />
                </div>
                <p className="text-xs text-espresso-500 mt-1">{b.email} · {b.experience_years} yrs · {b.commission_rate}% comm.</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-semibold ${b.is_available ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-600'}`}>
                    {b.is_available ? 'Accepting Bookings' : 'Unavailable'}
                  </span>
                  <button onClick={() => toggleAvail(b)} className="btn-secondary py-1.5 px-4 text-xs">
                    Toggle Status
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Beautician">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="luxury-label">Full Name</label><input required className="luxury-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
            <div><label className="luxury-label">Email</label><input type="email" required className="luxury-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className="luxury-label">Phone</label><input className="luxury-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="luxury-label">Temp Password</label><input type="password" required minLength={6} className="luxury-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
            <div><label className="luxury-label">Experience (Years)</label><input type="number" className="luxury-input" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} /></div>
            <div><label className="luxury-label">Commission (%)</label><input type="number" className="luxury-input" value={form.commission_rate} onChange={(e) => setForm({ ...form, commission_rate: e.target.value })} /></div>
          </div>
          <div><label className="luxury-label">Specialty</label><input required className="luxury-input" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></div>
          <div><label className="luxury-label">Bio</label><textarea rows={3} className="luxury-input resize-none" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Create Beautician Account</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

// 3. Admin Schedules & Time Slots
export function AdminSchedulesPage() {
  const toast = useToast();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ slot_label: '', start_time: '20:00', end_time: '21:00' });

  const load = useCallback(async () => {
    try {
      const { data } = await apiService.getAdminTimeSlots();
      setSlots(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addSlot = async (e) => {
    e.preventDefault();
    try {
      await apiService.createTimeSlot({
        slot_label: form.slot_label,
        start_time: `${form.start_time}:00`,
        end_time: `${form.end_time}:00`,
        display_order: slots.length + 1,
      });
      toast.success('Time slot added!');
      setForm({ slot_label: '', start_time: '20:00', end_time: '21:00' });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleSlot = async (slot) => {
    await apiService.updateTimeSlot(slot.id, { is_active: !slot.is_active });
    toast.success('Slot updated.');
    load();
  };

  return (
    <DashboardLayout title="Schedules & Time Slots" subtitle="Configure master booking time slots across the salon.">
      <div className="luxury-card p-6 mb-6">
        <h3 className="font-serif text-2xl text-espresso-900 mb-4">Add Master Time Slot</h3>
        <form onSubmit={addSlot} className="grid gap-4 sm:grid-cols-4 items-end">
          <div><label className="luxury-label">Label</label><input required placeholder="08:00 PM" className="luxury-input" value={form.slot_label} onChange={(e) => setForm({ ...form, slot_label: e.target.value })} /></div>
          <div><label className="luxury-label">Start Time</label><input type="time" required className="luxury-input" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} /></div>
          <div><label className="luxury-label">End Time</label><input type="time" required className="luxury-input" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} /></div>
          <button type="submit" className="btn-primary py-3">Add Slot</button>
        </form>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {slots.map((s) => (
            <div key={s.id} className="luxury-card p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-espresso-900">{s.slot_label}</p>
                <p className="text-xs text-espresso-500">{s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}</p>
              </div>
              <button
                onClick={() => toggleSlot(s)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ${s.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'}`}
              >
                {s.is_active ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

// 4. Admin Offers Management
export function AdminOffersPage() {
  const toast = useToast();
  const [offers, setOffers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    code: '', title: '', description: '', discount_type: 'percentage', discount_value: 15,
    min_order_amount: 1000, max_discount_amount: 1000,
    valid_from: new Date().toISOString().split('T')[0],
    valid_until: new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
  });

  const load = useCallback(async () => {
    const { data } = await apiService.getOffers({ include_inactive: true });
    setOffers(data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiService.createOffer({
        ...form,
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount),
        max_discount_amount: form.max_discount_amount ? Number(form.max_discount_amount) : null,
      });
      toast.success('Offer created!');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this offer?')) return;
    await apiService.deleteOffer(id);
    toast.success('Offer removed.');
    load();
  };

  return (
    <DashboardLayout
      title="Offers & Discounts"
      subtitle="Create promotional coupons and seasonal privileges."
      actions={
        <button onClick={() => setModalOpen(true)} className="btn-primary py-2 px-5 text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" /> New Offer
        </button>
      }
    >
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => (
          <div key={o.id} className="luxury-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="font-mono text-xs font-bold tracking-widest rounded-full bg-blush-50 border border-blush-200 px-3 py-1 text-rosegold-700">{o.code}</span>
                <span className="text-xs font-semibold text-espresso-500">
                  {o.discount_type === 'percentage' ? `${o.discount_value}% OFF` : `${formatCurrency(o.discount_value)} OFF`}
                </span>
              </div>
              <h3 className="font-serif text-2xl text-espresso-900">{o.title}</h3>
              <p className="text-xs text-espresso-500 mt-2">{o.description}</p>
              <p className="text-[11px] text-espresso-400 mt-3">
                Min: {formatCurrency(o.min_order_amount)} · Valid till {formatDate(o.valid_until)} · Used {o.used_count}x
              </p>
            </div>
            <button onClick={() => remove(o.id)} className="mt-4 btn-ghost text-rose-700 hover:bg-rose-50 text-xs self-start px-3">
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Promotional Offer">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="luxury-label">Promo Code</label><input required className="luxury-input uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
            <div>
              <label className="luxury-label">Discount Type</label>
              <select className="luxury-input" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div><label className="luxury-label">Discount Value</label><input type="number" required className="luxury-input" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} /></div>
            <div><label className="luxury-label">Min Order (₹)</label><input type="number" className="luxury-input" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} /></div>
            <div><label className="luxury-label">Valid From</label><input type="date" required className="luxury-input" value={form.valid_from} onChange={(e) => setForm({ ...form, valid_from: e.target.value })} /></div>
            <div><label className="luxury-label">Valid Until</label><input type="date" required className="luxury-input" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} /></div>
          </div>
          <div><label className="luxury-label">Title</label><input required className="luxury-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><label className="luxury-label">Description</label><textarea rows={2} className="luxury-input resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Create Offer</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

// 5. Admin Reviews Moderation
export function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);

  const load = useCallback(async () => {
    const { data } = await apiService.getReviews({ include_hidden: true });
    setReviews(data || []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (id) => {
    await apiService.toggleReviewPublish(id);
    toast.success('Review visibility updated.');
    load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    await apiService.deleteReview(id);
    toast.success('Review deleted.');
    load();
  };

  return (
    <DashboardLayout title="Customer Reviews" subtitle="Moderate verified guest ratings and testimonials.">
      <div className="space-y-4">
        {reviews.map((r) => (
          <div key={r.id} className="luxury-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <RatingStars rating={r.rating} />
                <span className="font-semibold text-sm text-espresso-900">{r.customer_name}</span>
                <span className="text-xs text-espresso-500">for {r.service_name} ({r.beautician_name})</span>
              </div>
              <p className="mt-2 text-sm text-espresso-600 italic">“{r.comment || 'No written comment'}”</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => toggle(r.id)} className="btn-secondary py-1.5 px-3.5 text-xs">
                {r.is_published ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Publish</>}
              </button>
              <button onClick={() => remove(r.id)} className="btn-ghost text-rose-700 hover:bg-rose-50 text-xs px-3">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

// 6. Admin Salon Settings
export function AdminSettingsPage() {
  const { salonInfo, refreshSalonInfo } = useSalon();
  const toast = useToast();
  const [form, setForm] = useState(salonInfo);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(salonInfo); }, [salonInfo]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiService.updateSalonSettings({
        salon_name: form.salon_name,
        tagline: form.tagline,
        email: form.email,
        phone: form.phone,
        address: form.address,
        city: form.city,
        working_days: form.working_days,
        cancellation_policy: form.cancellation_policy,
        about_story: form.about_story,
      });
      await refreshSalonInfo();
      toast.success('Salon settings updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Salon Settings" subtitle="Update brand info, contact details, and cancellation policy.">
      <form onSubmit={handleSave} className="luxury-card p-6 sm:p-8 max-w-3xl space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="luxury-label">Salon Name</label><input className="luxury-input" value={form.salon_name || ''} onChange={(e) => setForm({ ...form, salon_name: e.target.value })} /></div>
          <div><label className="luxury-label">City</label><input className="luxury-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="luxury-label">Contact Email</label><input className="luxury-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="luxury-label">Contact Phone</label><input className="luxury-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        </div>
        <div><label className="luxury-label">Tagline</label><input className="luxury-input" value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></div>
        <div><label className="luxury-label">Address</label><input className="luxury-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        <div><label className="luxury-label">Working Days</label><input className="luxury-input" value={form.working_days || ''} onChange={(e) => setForm({ ...form, working_days: e.target.value })} /></div>
        <div><label className="luxury-label">Cancellation Policy</label><textarea rows={3} className="luxury-input resize-none" value={form.cancellation_policy || ''} onChange={(e) => setForm({ ...form, cancellation_policy: e.target.value })} /></div>
        <div><label className="luxury-label">About Story</label><textarea rows={4} className="luxury-input resize-none" value={form.about_story || ''} onChange={(e) => setForm({ ...form, about_story: e.target.value })} /></div>
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Salon Settings'}
        </button>
      </form>
    </DashboardLayout>
  );
}
