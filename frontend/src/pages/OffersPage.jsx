import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check, Tag, ArrowRight, Sparkles } from 'lucide-react';
import { apiService, formatCurrency, formatDate } from '../services/api';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingSpinner, SectionHeading } from '../components/UI';

export default function OffersPage() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    apiService
      .getOffers()
      .then((res) => setOffers(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (offer) => {
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    setCopiedId(offer.id);
    toast.success(`Promo code ${offer.code} copied!`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="py-14 lg:py-20 bg-cream-100 min-h-[75vh]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Seasonal Privileges"
          title="Exclusive Offers &amp; Indulgences"
          subtitle="Apply any active code directly during checkout to enjoy special savings on your next ritual."
        />

        {loading ? (
          <LoadingSpinner />
        ) : offers.length === 0 ? (
          <div className="mt-12">
            <EmptyState
              icon={Tag}
              title="No active promotions right now"
              description="Check back soon for festive packages, bridal privileges, and seasonal treats."
              action={<Link to="/services" className="btn-primary">Browse Services</Link>}
            />
          </div>
        ) : (
          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <div key={offer.id} className="luxury-card overflow-hidden flex flex-col hover:shadow-card">
                <div className="relative aspect-[16/10] overflow-hidden bg-cream-200">
                  <img
                    src={offer.image_url || '/images/service-facial.jpg'}
                    alt={offer.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso-900/60 to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-rosegold-500 px-3 py-1 text-xs font-semibold text-white">
                    <Sparkles className="h-3 w-3" />
                    {offer.discount_type === 'percentage'
                      ? `${Number(offer.discount_value)}% OFF`
                      : `${formatCurrency(offer.discount_value)} OFF`}
                  </span>
                </div>

                <div className="p-6 flex flex-1 flex-col">
                  <h3 className="font-serif text-2xl font-medium text-espresso-900">{offer.title}</h3>
                  <p className="mt-2 text-sm text-espresso-500 leading-relaxed flex-1">
                    {offer.description}
                  </p>

                  <div className="mt-4 rounded-xl bg-cream-100 border border-dashed border-rosegold-400/70 p-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold tracking-[0.16em] text-espresso-900">
                      {offer.code}
                    </span>
                    <button
                      onClick={() => copyCode(offer)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-rosegold-600 border border-sand hover:bg-blush-50 transition-colors"
                    >
                      {copiedId === offer.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedId === offer.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] text-espresso-500">
                    <span>Min booking: {formatCurrency(offer.min_order_amount)}</span>
                    <span>Valid till {formatDate(offer.valid_until)}</span>
                  </div>

                  <Link
                    to={`/book?offer=${offer.code}`}
                    className="btn-primary mt-5 w-full py-2.5 text-xs uppercase tracking-[0.12em]"
                  >
                    Apply &amp; Book Now
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
