import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Star, RefreshCw, XCircle, CreditCard, Sparkles } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingSpinner, Modal, PaymentBadge, RatingStars, StatusBadge } from '../components/UI';

const TABS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

export default function CustomerAppointmentsPage() {
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Reschedule modal
  const [reschedTarget, setReschedTarget] = useState(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedSlots, setReschedSlots] = useState([]);
  const [reschedSlotId, setReschedSlotId] = useState('');

  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  // Review modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiService.getAppointments({ status: filter === 'all' ? undefined : filter });
      setAppointments(data || []);
    } catch {
      toast.error('Could not load appointments.');
    } finally {
      setLoading(false);
    }
  }, [filter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openReschedule = (appt) => {
    setReschedTarget(appt);
    setReschedDate(appt.appointment_date);
    setReschedSlotId('');
  };

  useEffect(() => {
    if (!reschedTarget || !reschedDate) return;
    apiService
      .getAvailableSlots({
        beautician_id: reschedTarget.beautician_id,
        service_id: reschedTarget.service_id,
        appointment_date: reschedDate,
        exclude_appointment_id: reschedTarget.id,
      })
      .then((res) => setReschedSlots(res.data || []))
      .catch(() => setReschedSlots([]));
  }, [reschedTarget, reschedDate]);

  const submitReschedule = async (e) => {
    e.preventDefault();
    try {
      await apiService.rescheduleAppointment(reschedTarget.id, {
        appointment_date: reschedDate,
        time_slot_id: Number(reschedSlotId),
      });
      toast.success('Appointment rescheduled!');
      setReschedTarget(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitCancel = async (e) => {
    e.preventDefault();
    try {
      await apiService.cancelAppointment(cancelTarget.id, { reason: cancelReason || 'Cancelled by customer' });
      toast.success('Appointment cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await apiService.submitReview({
        appointment_id: reviewTarget.id,
        rating: reviewRating,
        comment: reviewComment,
      });
      toast.success('Thank you for your review!');
      setReviewTarget(null);
      setReviewComment('');
      setReviewRating(5);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handlePayOnline = async (appt) => {
    try {
      await apiService.payAppointment(appt.id, {
        payment_status: 'paid',
        payment_method: 'online_upi',
        notes: 'Paid online via gateway sandbox.',
      });
      toast.success(`Payment confirmed for ${appt.booking_code}!`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="My Appointments"
      subtitle="Track, reschedule, cancel, pay, or review your salon visits."
      actions={
        <Link to="/book" className="btn-primary py-2 px-5 text-xs uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" /> New Booking
        </Link>
      }
    >
      {/* Status Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition-all ${
              filter === t
                ? 'bg-rosegold-500 text-white shadow-glow'
                : 'bg-white border border-sand text-espresso-700 hover:bg-blush-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : appointments.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No appointments found"
          description="Book your next hair, skin, or bridal ritual in under a minute."
          action={<Link to="/book" className="btn-primary">Book Appointment</Link>}
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => (
            <div key={appt.id} className="luxury-card p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={appt.service_image || '/images/service-facial.jpg'}
                    alt={appt.service_name}
                    className="h-20 w-20 rounded-2xl object-cover border border-sand hidden sm:block"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-2xl font-medium text-espresso-900">{appt.service_name}</h3>
                      <StatusBadge status={appt.status} />
                      {appt.payment && <PaymentBadge status={appt.payment.payment_status} />}
                    </div>
                    <p className="text-sm text-espresso-600 mt-1">
                      <strong>{formatDate(appt.appointment_date)}</strong> at <strong>{appt.slot_label}</strong> · with {appt.beautician_name}
                    </p>
                    <p className="text-xs text-espresso-400 mt-1 font-mono">
                      {appt.booking_code} · {appt.service_duration} min
                      {appt.offer_code ? ` · Offer: ${appt.offer_code}` : ''}
                    </p>
                    {appt.review && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-espresso-600">
                        <RatingStars rating={appt.review.rating} />
                        <span className="italic">“{appt.review.comment}”</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
                  <p className="font-serif text-2xl font-semibold text-rosegold-600">
                    {formatCurrency(appt.total_price)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['pending', 'confirmed'].includes(appt.status) && appt.payment?.payment_status === 'pending' && (
                      <button
                        onClick={() => handlePayOnline(appt)}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CreditCard className="h-3.5 w-3.5" /> Pay Now
                      </button>
                    )}
                    {['pending', 'confirmed'].includes(appt.status) && (
                      <>
                        <button
                          onClick={() => openReschedule(appt)}
                          className="inline-flex items-center gap-1 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-espresso-700 hover:border-rosegold-400"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                        </button>
                        <button
                          onClick={() => setCancelTarget(appt)}
                          className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </>
                    )}
                    {appt.status === 'completed' && !appt.review && (
                      <button
                        onClick={() => setReviewTarget(appt)}
                        className="inline-flex items-center gap-1 rounded-full bg-rosegold-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rosegold-600"
                      >
                        <Star className="h-3.5 w-3.5" /> Rate &amp; Review
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(reschedTarget)}
        onClose={() => setReschedTarget(null)}
        title="Reschedule Appointment"
        subtitle={reschedTarget ? `${reschedTarget.service_name} (${reschedTarget.booking_code})` : ''}
      >
        <form onSubmit={submitReschedule} className="space-y-5">
          <div>
            <label className="luxury-label">New Date</label>
            <input
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              value={reschedDate}
              onChange={(e) => setReschedDate(e.target.value)}
              className="luxury-input"
            />
          </div>
          <div>
            <label className="luxury-label">Available Time Slots</label>
            <div className="grid grid-cols-3 gap-2">
              {reschedSlots.map((s) => (
                <button
                  type="button"
                  key={s.time_slot_id}
                  disabled={!s.available}
                  onClick={() => setReschedSlotId(String(s.time_slot_id))}
                  className={`rounded-xl border py-2.5 text-xs font-semibold transition-all ${
                    !s.available
                      ? 'bg-stone-100 text-stone-400 cursor-not-allowed line-through'
                      : String(reschedSlotId) === String(s.time_slot_id)
                      ? 'bg-rosegold-500 text-white border-rosegold-500'
                      : 'bg-white border-sand hover:border-rosegold-400'
                  }`}
                >
                  {s.slot_label}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={!reschedSlotId} className="btn-primary w-full">
            Confirm New Time
          </button>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
        subtitle={cancelTarget ? `Are you sure you want to cancel ${cancelTarget.booking_code}?` : ''}
      >
        <form onSubmit={submitCancel} className="space-y-4">
          <div>
            <label className="luxury-label">Reason (Optional)</label>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="luxury-input resize-none"
              placeholder="Schedule change, feeling unwell..."
            />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setCancelTarget(null)} className="btn-secondary flex-1">
              Keep Booking
            </button>
            <button type="submit" className="btn-primary bg-rose-600 hover:bg-rose-700 flex-1 shadow-none">
              Confirm Cancel
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Share Your Experience"
        subtitle={reviewTarget ? `${reviewTarget.service_name} with ${reviewTarget.beautician_name}` : ''}
      >
        <form onSubmit={submitReview} className="space-y-5">
          <div>
            <label className="luxury-label">Your Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      star <= reviewRating
                        ? 'fill-champagne-500 text-champagne-500'
                        : 'text-sand hover:text-champagne-400'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="luxury-label">Your Review</label>
            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="luxury-input resize-none"
              placeholder="Tell others how your session felt..."
            />
          </div>
          <button type="submit" className="btn-primary w-full">Submit Review</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
