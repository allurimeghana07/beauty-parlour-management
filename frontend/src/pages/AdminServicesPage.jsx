import { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, Clock } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, Modal } from '../components/UI';

const IMAGE_OPTIONS = [
  { label: 'Luxury Hair Styling', value: '/images/service-hair.jpg' },
  { label: 'Honey Balayage Hair Color', value: '/images/service-haircolor.jpg' },
  { label: 'Serene Facial Spa', value: '/images/service-facial.jpg' },
  { label: 'Organic Waxing & Grooming', value: '/images/service-waxing.jpg' },
  { label: 'Bridal Sanctuary Suite', value: '/images/hero-salon.jpg' },
  { label: 'Atelier Lounge', value: '/images/about-studio.jpg' },
];

const EMPTY_FORM = {
  category_id: '',
  name: '',
  short_description: '',
  description: '',
  price: '',
  duration_minutes: 60,
  image_url: '/images/service-facial.jpg',
  benefits: '',
  is_available: true,
  is_featured: false,
};

export default function AdminServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        apiService.getServices({ include_unavailable: true }),
        apiService.getCategories(),
      ]);
      setServices(sRes.data || []);
      setCategories(cRes.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id || '' });
    setModalOpen(true);
  };

  const openEdit = (svc) => {
    setEditing(svc);
    setForm({
      category_id: svc.category_id,
      name: svc.name,
      short_description: svc.short_description || '',
      description: svc.description,
      price: svc.price,
      duration_minutes: svc.duration_minutes,
      image_url: svc.image_url || '/images/service-facial.jpg',
      benefits: svc.benefits || '',
      is_available: svc.is_available,
      is_featured: svc.is_featured,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        duration_minutes: Number(form.duration_minutes),
      };
      if (editing) {
        await apiService.updateService(editing.id, payload);
        toast.success('Service updated!');
      } else {
        await apiService.createService(payload);
        toast.success('New service added!');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (svc) => {
    if (!window.confirm(`Delete or deactivate "${svc.name}"?`)) return;
    try {
      const { data } = await apiService.deleteService(svc.id);
      toast.success(data.message || 'Service updated.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Services Management"
      subtitle="Add, edit, price, and organize your beauty treatment menu."
      actions={
        <button onClick={openCreate} className="btn-primary py-2.5 px-5 text-xs uppercase tracking-wider">
          <Plus className="h-4 w-4" /> Add Service
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div key={svc.id} className="luxury-card overflow-hidden flex flex-col">
              <div className="relative aspect-[16/10] bg-cream-200">
                <img src={svc.image_url || '/images/service-facial.jpg'} alt={svc.name} className="h-full w-full object-cover" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-espresso-800">
                    {svc.category_name}
                  </span>
                  {!svc.is_available && (
                    <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                      Hidden
                    </span>
                  )}
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between gap-2">
                  <h3 className="font-serif text-xl font-medium text-espresso-900">{svc.name}</h3>
                  <span className="font-serif text-xl font-semibold text-rosegold-600">{formatCurrency(svc.price)}</span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-espresso-500">
                  <Clock className="h-3.5 w-3.5" /> {svc.duration_minutes} min
                  {svc.is_featured && <span className="ml-2 text-rosegold-600 font-semibold">• Featured</span>}
                </p>
                <p className="mt-2 text-xs text-espresso-500 line-clamp-2 flex-1">{svc.short_description || svc.description}</p>
                <div className="mt-4 flex gap-2 border-t border-sand pt-3">
                  <button onClick={() => openEdit(svc)} className="btn-secondary flex-1 py-2 text-xs">
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(svc)}
                    className="inline-flex items-center justify-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Beauty Service' : 'Add New Beauty Service'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="luxury-label">Service Name</label>
              <input
                required
                className="luxury-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="luxury-label">Category</label>
              <select
                required
                className="luxury-input"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="luxury-label">Price (₹)</label>
              <input
                type="number"
                required
                min={1}
                className="luxury-input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <div>
              <label className="luxury-label">Duration (Minutes)</label>
              <input
                type="number"
                required
                min={15}
                step={15}
                className="luxury-input"
                value={form.duration_minutes}
                onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="luxury-label">Image</label>
            <select
              className="luxury-input"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
            >
              {IMAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="luxury-label">Short Summary</label>
            <input
              className="luxury-input"
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
            />
          </div>

          <div>
            <label className="luxury-label">Full Description</label>
            <textarea
              required
              rows={3}
              className="luxury-input resize-none"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="luxury-label">Included Benefits (separate with | )</label>
            <input
              className="luxury-input"
              placeholder="Consultation|Steam therapy|Luxury serum mask"
              value={form.benefits}
              onChange={(e) => setForm({ ...form, benefits: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_available}
                onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                className="rounded accent-rosegold-500 h-4 w-4"
              />
              Available for booking
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="rounded accent-rosegold-500 h-4 w-4"
              />
              Feature on Home page
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1">{editing ? 'Save Changes' : 'Create Service'}</button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
