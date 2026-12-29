import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Calendar, Clock, User, Sparkles, Printer, ArrowRight } from 'lucide-react';
import { apiService, formatCurrency, formatDate } from '../services/api';
import { LoadingSpinner, PaymentBadge, StatusBadge } from '../components/UI';

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const [appt, setAppt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService
      .getAppointmentByCode(bookingId)
      .then((res) => setAppt(res.data))
      .catch(() => setAppt(null))
      .finally(() => setLoading(false));
  }, [bookingId]);

  if (loading) return <LoadingSpinner label="Retrieving confirmation receipt..." />;
  if (!appt) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h2 className="font-serif text-3xl text-espresso-900">Booking Not Found</h2>
        <p className="mt-2 text-sm text-espresso-500">We could not locate booking {bookingId}.</p>
        <Link to="/customer/appointments" className="btn-primary mt-6">View My Appointments</Link>
      </div>
    );
  }

  return (
    <div className="py-14 lg:py-20 bg-cream-100 px-4">
      <div className="mx-auto max-w-2xl luxury-card p-7 sm:p-11">
        <div className="text-center border-b border-sand pb-7">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="section-eyebrow justify-center">Reservation Received</p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-espresso-900">
            Your Visit Is Confirmed
          </h1>
          <p className="mt-2 text-sm text-espresso-500">
            We look forward to welcoming you at Lumière Atelier.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-cream-200 px-5 py-2 text-sm font-mono font-bold tracking-wider text-espresso-900">
            Booking ID: {appt.booking_code}
          </div>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 text-sm">
          <div className="rounded-2xl bg-cream-50 border border-sand/80 p-4">
            <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-rosegold-500" /> Treatment
            </p>
            <p className="mt-1 font-serif text-xl font-medium text-espresso-900">{appt.service_name}</p>
            <p className="text-xs text-espresso-500">{appt.service_duration} minutes</p>
          </div>
          <div className="rounded-2xl bg-cream-50 border border-sand/80 p-4">
            <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-rosegold-500" /> Specialist
            </p>
            <p className="mt-1 font-serif text-xl font-medium text-espresso-900">{appt.beautician_name}</p>
            <p className="text-xs text-espresso-500">{appt.beautician_specialty}</p>
          </div>
          <div className="rounded-2xl bg-cream-50 border border-sand/80 p-4">
            <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-rosegold-500" /> Date
            </p>
            <p className="mt-1 font-semibold text-espresso-900">{formatDate(appt.appointment_date)}</p>
          </div>
          <div className="rounded-2xl bg-cream-50 border border-sand/80 p-4">
            <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-rosegold-500" /> Time &amp; Status
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-semibold text-espresso-900">{appt.slot_label}</span>
              <StatusBadge status={appt.status} />
            </div>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="mt-6 rounded-2xl border border-sand p-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-espresso-500">Service Amount</span>
            <span>{formatCurrency(appt.base_price)}</span>
          </div>
          {Number(appt.discount_amount) > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Offer Discount {appt.offer_code ? `(${appt.offer_code})` : ''}</span>
              <span>-{formatCurrency(appt.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-base border-t border-sand pt-2.5">
            <span>Total</span>
            <span className="font-serif text-2xl text-rosegold-600">{formatCurrency(appt.total_price)}</span>
          </div>
          {appt.payment && (
            <div className="flex items-center justify-between pt-2 text-xs text-espresso-500">
              <span>
                Ref: <strong className="font-mono text-espresso-700">{appt.payment.transaction_ref}</strong> ({appt.payment.payment_method.replace(/_/g, ' ')})
              </span>
              <PaymentBadge status={appt.payment.payment_status} />
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-3 justify-center print:hidden">
          <button onClick={() => window.print()} className="btn-secondary">
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
          <Link to="/customer/appointments" className="btn-primary">
            View My Appointments
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
