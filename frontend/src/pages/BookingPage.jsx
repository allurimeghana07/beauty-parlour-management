import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Tag,
  Wallet,
  CreditCard,
  Smartphone,
  Building2,
  Sparkles,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { apiService, formatCurrency, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, RatingStars, SectionHeading } from '../components/UI';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Pay at Salon (Cash)', desc: 'Reserve now, settle at reception.', icon: Wallet },
  { id: 'online_upi', label: 'Online UPI Gateway', desc: 'Instant confirmation (Sandbox ready).', icon: Smartphone },
  { id: 'online_card_gateway', label: 'Card Gateway Checkout', desc: 'Redirect-ready. Zero card data stored.', icon: CreditCard },
  { id: 'online_netbanking', label: 'Netbanking Gateway', desc: 'Secure bank checkout (Sandbox ready).', icon: Building2 },
];

function getTodayStr() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().split('T')[0];
}

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const toast = useToast();

  const [services, setServices] = useState([]);
  const [beauticians, setBeauticians] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [serviceId, setServiceId] = useState(searchParams.get('service') || '');
  const [beauticianId, setBeauticianId] = useState(searchParams.get('beautician') || '');
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const tmr = new Date(Date.now() + 86400000);
    return tmr.toISOString().split('T')[0];
  });
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [timeSlotId, setTimeSlotId] = useState('');

  const [offerCode, setOfferCode] = useState(searchParams.get('offer') || '');
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [offerError, setOfferError] = useState('');
  const [validatingOffer, setValidatingOffer] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([apiService.getServices(), apiService.getBeauticians()])
      .then(([sRes, bRes]) => {
        const sList = sRes.data || [];
        const bList = bRes.data || [];
        setServices(sList);
        setBeauticians(bList);
        if (!searchParams.get('service') && sList.length > 0) setServiceId(String(sList[0].id));
        if (!searchParams.get('beautician') && bList.length > 0) setBeauticianId(String(bList[0].id));
      })
      .catch(() => toast.error('Could not load booking data.'))
      .finally(() => setLoadingInit(false));
  }, [searchParams, toast]);

  const selectedService = services.find((s) => String(s.id) === String(serviceId));
  const selectedBeautician = beauticians.find((b) => String(b.id) === String(beauticianId));

  const fetchSlots = useCallback(async () => {
    if (!serviceId || !beauticianId || !appointmentDate) return;
    setSlotsLoading(true);
    setTimeSlotId('');
    try {
      const { data } = await apiService.getAvailableSlots({
        service_id: serviceId,
        beautician_id: beauticianId,
        appointment_date: appointmentDate,
      });
      setSlots(data || []);
    } catch {
      setSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  }, [serviceId, beauticianId, appointmentDate]);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // Reset applied offer when service price changes
  useEffect(() => {
    setAppliedOffer(null);
    setOfferError('');
  }, [serviceId]);

  const handleValidateOffer = async () => {
    if (!offerCode.trim() || !selectedService) return;
    setValidatingOffer(true);
    setOfferError('');
    try {
      const { data } = await apiService.validateOffer({
        code: offerCode.trim(),
        amount: selectedService.price,
      });
      if (data.valid) {
        setAppliedOffer(data);
        toast.success(data.message);
      } else {
        setAppliedOffer(null);
        setOfferError(data.message);
      }
    } catch (err) {
      setAppliedOffer(null);
      setOfferError(getErrorMessage(err));
    } finally {
      setValidatingOffer(false);
    }
  };

  const basePrice = Number(selectedService?.price || 0);
  const discount = Number(appliedOffer?.discount_amount || 0);
  const finalTotal = Math.max(0, basePrice - discount);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in as a customer to complete your booking.');
      navigate('/login', { state: { from: `/book?service=${serviceId}&beautician=${beauticianId}` } });
      return;
    }
    if (user?.role !== 'customer') {
      toast.error('Please sign in with a customer account to book an appointment.');
      return;
    }
    if (!serviceId || !beauticianId || !appointmentDate || !timeSlotId) {
      toast.error('Please choose a service, beautician, date, and available time slot.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await apiService.createAppointment({
        service_id: Number(serviceId),
        beautician_id: Number(beauticianId),
        appointment_date: appointmentDate,
        time_slot_id: Number(timeSlotId),
        offer_code: appliedOffer ? appliedOffer.code : null,
        payment_method: paymentMethod,
        notes,
      });
      toast.success(`Appointment confirmed! ID: ${data.booking_code}`);
      navigate(`/booking-confirmation/${data.booking_code}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      fetchSlots(); // Refresh slots in case of concurrent conflict
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) return <LoadingSpinner label="Preparing booking studio..." />;

  const selectedSlotObj = slots.find((s) => String(s.time_slot_id) === String(timeSlotId));

  return (
    <div className="py-12 lg:py-16 bg-cream-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Reserve Your Ritual"
          title="Book an Appointment"
          subtitle="Real-time stylist availability backed directly by our schedule to guarantee your private session."
        />

        {!isAuthenticated && (
          <div className="mt-8 rounded-2xl border border-blush-200 bg-blush-50/70 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-espresso-800 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-rosegold-600 shrink-0" />
              Sign in or create a free client account to confirm your reservation.
            </p>
            <div className="flex gap-2 shrink-0">
              <Link to="/login" state={{ from: '/book' }} className="btn-secondary py-2 px-4 text-xs">Sign In</Link>
              <Link to="/register" className="btn-primary py-2 px-4 text-xs">Register</Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-10 grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Selection Steps */}
          <div className="lg:col-span-8 space-y-6">
            {/* Step 1: Service */}
            <div className="luxury-card p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-3 mb-5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rosegold-500 text-xs font-sans font-bold text-white">1</span>
                Select Your Beauty Service
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {services.map((svc) => {
                  const active = String(svc.id) === String(serviceId);
                  return (
                    <button
                      type="button"
                      key={svc.id}
                      onClick={() => setServiceId(String(svc.id))}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        active
                          ? 'border-rosegold-500 bg-blush-50/70 ring-2 ring-blush-200/70'
                          : 'border-sand bg-cream-50/60 hover:border-rosegold-400'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-serif text-xl font-medium text-espresso-900 leading-tight">{svc.name}</p>
                          <p className="mt-1 text-xs text-espresso-500">{svc.category_name} · {svc.duration_minutes} min</p>
                        </div>
                        <span className="font-serif text-lg font-semibold text-rosegold-600 shrink-0">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Beautician */}
            <div className="luxury-card p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-3 mb-5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rosegold-500 text-xs font-sans font-bold text-white">2</span>
                Choose Preferred Specialist
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {beauticians.map((b) => {
                  const active = String(b.id) === String(beauticianId);
                  return (
                    <button
                      type="button"
                      key={b.id}
                      onClick={() => setBeauticianId(String(b.id))}
                      className={`flex items-center gap-3.5 text-left rounded-2xl border p-3.5 transition-all ${
                        active
                          ? 'border-rosegold-500 bg-blush-50/70 ring-2 ring-blush-200/70'
                          : 'border-sand bg-cream-50/60 hover:border-rosegold-400'
                      }`}
                    >
                      <img
                        src={b.avatar_url || '/images/service-hair.jpg'}
                        alt={b.full_name}
                        className="h-14 w-14 rounded-full object-cover border border-sand shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-espresso-900 truncate">{b.full_name}</p>
                        <p className="text-[11px] text-rosegold-600 truncate">{b.specialty}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <RatingStars rating={b.rating} showValue />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Date & Real-Time Slots */}
            <div className="luxury-card p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-3 mb-5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rosegold-500 text-xs font-sans font-bold text-white">3</span>
                Select Date &amp; Available Time Slot
              </h2>
              <div className="max-w-xs mb-6">
                <label className="luxury-label">Appointment Date</label>
                <input
                  type="date"
                  min={getTodayStr()}
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="luxury-input"
                  required
                />
              </div>

              {slotsLoading ? (
                <p className="text-sm text-espresso-500 py-4">Checking real-time availability...</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {slots.map((slot) => {
                    const active = String(slot.time_slot_id) === String(timeSlotId);
                    return (
                      <button
                        type="button"
                        key={slot.time_slot_id}
                        disabled={!slot.available}
                        onClick={() => setTimeSlotId(String(slot.time_slot_id))}
                        title={slot.reason || 'Available'}
                        className={`rounded-xl border px-3 py-3 text-center transition-all ${
                          !slot.available
                            ? 'border-sand/60 bg-stone-100 text-stone-400 cursor-not-allowed line-through'
                            : active
                            ? 'border-rosegold-500 bg-rosegold-500 text-white shadow-glow'
                            : 'border-sand bg-white text-espresso-800 hover:border-rosegold-400 hover:bg-blush-50'
                        }`}
                      >
                        <p className="text-sm font-semibold">{slot.slot_label}</p>
                        {!slot.available && (
                          <p className="text-[10px] no-underline mt-0.5 text-stone-500">{slot.reason}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {slots.length > 0 && slots.every((s) => !s.available) && (
                <p className="mt-4 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  All slots are unavailable on this date for the chosen specialist. Please try another date or stylist.
                </p>
              )}
            </div>

            {/* Step 4: Payment Method & Notes */}
            <div className="luxury-card p-6 sm:p-7">
              <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-3 mb-5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rosegold-500 text-xs font-sans font-bold text-white">4</span>
                Payment Preference &amp; Notes
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 mb-5">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  const active = paymentMethod === pm.id;
                  return (
                    <button
                      type="button"
                      key={pm.id}
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`flex items-start gap-3 text-left rounded-2xl border p-4 transition-all ${
                        active
                          ? 'border-rosegold-500 bg-blush-50/70'
                          : 'border-sand bg-cream-50/60 hover:border-rosegold-400'
                      }`}
                    >
                      <Icon className="h-5 w-5 text-rosegold-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-espresso-900">{pm.label}</p>
                        <p className="text-xs text-espresso-500 mt-0.5">{pm.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="luxury-label">Special Preferences / Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="luxury-input resize-none"
                  placeholder="Sensitive skin note, bridal outfit colors, preferred beverage..."
                />
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-espresso-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                For your security, we never collect or store payment card details directly.
              </p>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="luxury-card p-6 sm:p-7">
              <h3 className="font-serif text-2xl font-medium text-espresso-900 border-b border-sand pb-3">
                Booking Summary
              </h3>

              <div className="mt-4 space-y-3.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-espresso-500">Service</span>
                  <span className="font-semibold text-espresso-900 text-right">{selectedService?.name || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-espresso-500">Specialist</span>
                  <span className="font-semibold text-espresso-900 text-right">{selectedBeautician?.full_name || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-espresso-500 flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> Date</span>
                  <span className="font-semibold text-espresso-900">{appointmentDate || '—'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-espresso-500 flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Time</span>
                  <span className="font-semibold text-espresso-900">
                    {selectedSlotObj ? `${selectedSlotObj.slot_label} (${selectedService?.duration_minutes}m)` : 'Select a slot'}
                  </span>
                </div>
              </div>

              {/* Promo Code */}
              <div className="mt-6 border-t border-sand pt-5">
                <label className="luxury-label flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-rosegold-500" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={offerCode}
                    onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                    placeholder="e.g. GLOW20"
                    className="luxury-input py-2.5 text-xs font-mono uppercase tracking-wider"
                  />
                  <button
                    type="button"
                    disabled={validatingOffer || !offerCode.trim()}
                    onClick={handleValidateOffer}
                    className="btn-secondary py-2 px-4 text-xs shrink-0"
                  >
                    {validatingOffer ? '...' : 'Apply'}
                  </button>
                </div>
                {appliedOffer && (
                  <p className="mt-2 text-xs text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {appliedOffer.message}
                  </p>
                )}
                {offerError && <p className="mt-2 text-xs text-rose-600">{offerError}</p>}
              </div>

              {/* Totals */}
              <div className="mt-5 space-y-2 border-t border-sand pt-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-espresso-500">Service Fee</span>
                  <span className="text-espresso-800">{formatCurrency(basePrice)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({appliedOffer?.code})</span>
                    <span>-{formatCurrency(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline border-t border-sand pt-3">
                  <span className="font-semibold text-espresso-900">Total Payable</span>
                  <span className="font-serif text-3xl font-semibold text-rosegold-600">
                    {formatCurrency(finalTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !timeSlotId}
                className="btn-primary w-full py-3.5 mt-6"
              >
                {submitting ? 'Confirming Reservation...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
