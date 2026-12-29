import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { apiService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { SectionHeading } from '../components/UI';

export default function ContactPage() {
  const { salonInfo } = useSalon();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await apiService.submitContact(form);
      toast.success(data.message || 'Inquiry sent!');
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-14 lg:py-20 bg-cream-100">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Concierge"
          title="Connect With Our Sanctuary"
          subtitle="Have questions about bridal packages, skin consultations, or group bookings? We would love to assist you."
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Info */}
          <div className="lg:col-span-5 space-y-5">
            <div className="luxury-card p-7 bg-espresso-900 text-cream-50 border-espresso-800">
              <h3 className="font-serif text-3xl font-medium">Visit the Atelier</h3>
              <p className="mt-2 text-sm text-cream-200/80">
                Walk-ins are warmly welcomed subject to specialist availability.
              </p>
              <div className="mt-7 space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin className="h-5 w-5 text-champagne-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Address</p>
                    <p className="text-cream-200/80">{salonInfo.address}, {salonInfo.city}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Phone className="h-5 w-5 text-champagne-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Phone</p>
                    <p className="text-cream-200/80">{salonInfo.phone}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Mail className="h-5 w-5 text-champagne-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Email</p>
                    <p className="text-cream-200/80">{salonInfo.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Clock className="h-5 w-5 text-champagne-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Hours</p>
                    <p className="text-cream-200/80">{salonInfo.working_days}: 9:00 AM – 8:00 PM</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-sand shadow-soft aspect-[16/9]">
              <img src="/images/about-studio.jpg" alt="Salon Reception" className="h-full w-full object-cover" />
            </div>
          </div>

          {/* Form */}
          <div className="lg:col-span-7 luxury-card p-7 sm:p-9">
            {sent ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-4">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="font-serif text-3xl text-espresso-900">Message Received</h3>
                <p className="mt-2 max-w-md text-sm text-espresso-500">
                  Thank you for writing to {salonInfo.salon_name}. Our concierge team will respond within 24 hours.
                </p>
                <button onClick={() => setSent(false)} className="btn-secondary mt-6">
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="font-serif text-3xl text-espresso-900 mb-2">Send a Message</h3>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="luxury-label">Full Name</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="luxury-input"
                      placeholder="Your name"
                    />
                  </div>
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
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="luxury-label">Phone (Optional)</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="luxury-input"
                      placeholder="+91 98000 00000"
                    />
                  </div>
                  <div>
                    <label className="luxury-label">Subject</label>
                    <input
                      type="text"
                      required
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="luxury-input"
                      placeholder="Bridal Consultation"
                    />
                  </div>
                </div>
                <div>
                  <label className="luxury-label">Message</label>
                  <textarea
                    rows={5}
                    required
                    minLength={10}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="luxury-input resize-none"
                    placeholder="Share your preferred dates, services, or questions..."
                  />
                </div>
                <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                  <Send className="h-4 w-4" />
                  {submitting ? 'Sending...' : 'Send Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
