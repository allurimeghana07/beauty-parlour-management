import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, ShieldCheck, Sparkles } from 'lucide-react';
import { apiService, formatCurrency, formatDate } from '../services/api';
import { LoadingSpinner, RatingStars } from '../components/UI';

export default function ServiceDetailsPage() {
  const { id } = useParams();
  const [service, setService] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiService.getService(id),
      apiService.getReviews({ service_id: id }),
    ])
      .then(([sRes, rRes]) => {
        setService(sRes.data);
        setReviews(rRes.data || []);
      })
      .catch(() => setService(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner />;
  if (!service) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h2 className="font-serif text-3xl text-espresso-900">Service not found</h2>
        <Link to="/services" className="btn-primary mt-6">Back to Services</Link>
      </div>
    );
  }

  const benefitsList = (service.benefits || '')
    .split('|')
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="py-12 lg:py-16 bg-cream-100">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          to="/services"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-espresso-600 hover:text-rosegold-600 mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Menu
        </Link>

        <div className="grid gap-10 lg:grid-cols-12 items-start">
          {/* Image */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border-4 border-white shadow-card aspect-[4/3] bg-cream-200">
              <img
                src={service.image_url || '/images/service-facial.jpg'}
                alt={service.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Details */}
          <div className="lg:col-span-6 luxury-card p-7 sm:p-9">
            <div className="flex flex-wrap items-center gap-2.5">
              {service.category_name && (
                <span className="rounded-full bg-blush-50 border border-blush-200 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-rosegold-700">
                  {service.category_name}
                </span>
              )}
              {service.is_available ? (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Available
                </span>
              ) : (
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">
                  Currently Unavailable
                </span>
              )}
            </div>

            <h1 className="mt-4 font-serif text-4xl sm:text-5xl font-medium text-espresso-900 leading-tight">
              {service.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-5 border-b border-sand/80 pb-5">
              <span className="font-serif text-3xl font-semibold text-rosegold-600">
                {formatCurrency(service.price)}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm text-espresso-600">
                <Clock className="h-4 w-4 text-champagne-500" />
                {service.duration_minutes} minutes
              </span>
              {reviews.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <RatingStars rating={service.average_rating} showValue />
                  <span className="text-xs text-espresso-500">({reviews.length} reviews)</span>
                </div>
              )}
            </div>

            <p className="mt-5 text-sm sm:text-base text-espresso-600 leading-relaxed">
              {service.description}
            </p>

            {benefitsList.length > 0 && (
              <div className="mt-6">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso-700 mb-3">
                  What’s Included
                </h3>
                <ul className="space-y-2.5">
                  {benefitsList.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-2.5 text-sm text-espresso-700">
                      <CheckCircle2 className="h-4 w-4 text-rosegold-500 shrink-0" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                to={`/book?service=${service.id}`}
                className="btn-primary flex-1 py-3.5"
              >
                <Calendar className="h-4 w-4" />
                Book This Service
              </Link>
              <Link to="/offers" className="btn-secondary py-3.5">
                <Sparkles className="h-4 w-4" />
                View Offers
              </Link>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-espresso-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Free rescheduling up to 4 hours before your visit.
            </p>
          </div>
        </div>

        {/* Reviews */}
        <section className="mt-16">
          <h2 className="font-serif text-3xl font-medium text-espresso-900 mb-6">
            Client Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <div className="luxury-card p-8 text-center text-sm text-espresso-500">
              No reviews yet for this service. Book your visit and be the first to share your experience!
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {reviews.map((rev) => (
                <div key={rev.id} className="luxury-card p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-espresso-900 text-sm">{rev.customer_name}</p>
                      <p className="text-xs text-espresso-500">
                        with {rev.beautician_name} · {formatDate(rev.created_at?.split('T')[0])}
                      </p>
                    </div>
                    <RatingStars rating={rev.rating} />
                  </div>
                  {rev.comment && (
                    <p className="mt-3 text-sm text-espresso-600 leading-relaxed italic">
                      “{rev.comment}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
