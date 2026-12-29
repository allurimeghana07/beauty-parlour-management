import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Calendar,
  Award,
  Heart,
  ShieldCheck,
  Clock,
  Tag,
  Star,
} from 'lucide-react';
import { apiService, formatCurrency } from '../services/api';
import { useSalon } from '../context/SalonContext';
import ServiceCard from '../components/ServiceCard';
import BeauticianCard from '../components/BeauticianCard';
import { RatingStars, SectionHeading } from '../components/UI';

export default function HomePage() {
  const { salonInfo } = useSalon();
  const [summary, setSummary] = useState(null);
  const [offers, setOffers] = useState([]);

  useEffect(() => {
    apiService
      .getHomeSummary()
      .then((res) => setSummary(res.data))
      .catch(() => {});
    apiService
      .getOffers()
      .then((res) => setOffers(res.data || []))
      .catch(() => {});
  }, []);

  const services = summary?.featured_services || [];
  const beauticians = summary?.beauticians || [];
  const reviews = summary?.reviews || [];
  const topOffer = offers[0];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-cream-100 via-blush-50/50 to-cream-200/70">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-blush-200/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-champagne-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-rosegold-400/40 bg-white/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-rosegold-700 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" />
                {salonInfo.city}’s Premier Beauty Sanctuary
              </div>

              <h1 className="mt-6 font-serif text-5xl sm:text-6xl lg:text-[4.3rem] font-medium leading-[1.06] tracking-tight text-espresso-900">
                Elegance in every <span className="italic text-rosegold-600">ritual</span>, calm in every touch.
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-lg text-espresso-600 leading-relaxed font-light">
                Discover bespoke hair artistry, luminous bridal makeup, restorative botanical facials, and effortless online appointment scheduling tailored around your grace.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link to="/book" className="btn-primary px-8 py-3.5">
                  <Calendar className="h-4 w-4" />
                  Book Appointment
                </Link>
                <Link to="/services" className="btn-secondary px-7 py-3.5">
                  Explore Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Quiet trust metrics */}
              <div className="mt-10 grid grid-cols-3 gap-6 max-w-md border-t border-sand pt-6">
                <div>
                  <p className="font-serif text-3xl font-semibold text-espresso-900">
                    {summary?.stats?.happy_clients || '4,800+'}
                  </p>
                  <p className="text-xs text-espresso-500 mt-0.5">Radiant Clients</p>
                </div>
                <div>
                  <p className="font-serif text-3xl font-semibold text-espresso-900">
                    {summary?.stats?.total_services || '13+'}
                  </p>
                  <p className="text-xs text-espresso-500 mt-0.5">Signature Rituals</p>
                </div>
                <div>
                  <p className="font-serif text-3xl font-semibold text-espresso-900 flex items-center gap-1.5">
                    {summary?.stats?.average_rating || '4.9'}
                    <Star className="h-5 w-5 fill-champagne-500 text-champagne-500" />
                  </p>
                  <p className="text-xs text-espresso-500 mt-0.5">Guest Rating</p>
                </div>
              </div>
            </div>

            {/* Right Editorial Arched Visual */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-xl">
                <div className="overflow-hidden rounded-t-[200px] rounded-b-3xl border-[6px] border-white bg-cream-200 shadow-card aspect-[4/4.3]">
                  <img
                    src="/images/hero-salon.jpg"
                    alt="Lumière Atelier Luxury Salon Interior"
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Floating Glass Card */}
                <div className="hidden sm:flex items-center gap-3.5 absolute -left-8 bottom-12 rounded-2xl border border-white/80 bg-white/90 px-5 py-4 shadow-card backdrop-blur-md">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blush-100 text-rosegold-600">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rosegold-600">
                      Instant Booking
                    </p>
                    <p className="text-sm font-medium text-espresso-900">
                      Live Stylist Availability
                    </p>
                  </div>
                </div>

                {/* Floating Offer Badge */}
                {topOffer && (
                  <Link
                    to="/offers"
                    className="hidden sm:flex items-center gap-3 absolute -right-6 top-16 rounded-2xl border border-sand bg-espresso-900/90 px-5 py-3.5 text-cream-50 shadow-card backdrop-blur-md hover:bg-rosegold-600 transition-colors"
                  >
                    <Tag className="h-4 w-4 text-champagne-400" />
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-champagne-400">
                        Use Code {topOffer.code}
                      </p>
                      <p className="text-xs font-medium">{topOffer.title.split('—')[1]?.trim() || 'Special Privilege'}</p>
                    </div>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Pillars */}
      <section className="border-y border-sand/70 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Award, title: 'Master Artisans', desc: 'Certified stylists, bridal artists & dermal specialists.' },
              { icon: ShieldCheck, title: 'Botanical Luxury', desc: 'Cruelty-free, ammonia-free & dermatologist-curated formulas.' },
              { icon: Heart, title: 'Zero Double-Booking', desc: 'Real-time database-verified slots reserved solely for you.' },
              { icon: Sparkles, title: 'Serene Suites', desc: 'Private sunlit rooms crafted for unhurried calm.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush-50 border border-blush-200/80 text-rosegold-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-medium text-espresso-900">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-espresso-500">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Services */}
      <section className="py-20 lg:py-24 bg-cream-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Curated Menu"
            title="Signature Beauty Rituals"
            subtitle="Thoughtfully designed treatments combining clinical skincare efficacy, couture artistry, and serene sensory indulgence."
          />

          <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <ServiceCard key={svc.id} service={svc} />
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link to="/services" className="btn-secondary px-8">
              View All Services &amp; Prices
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Brand Story Split */}
      <section className="py-20 bg-white border-y border-sand/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="relative">
              <div className="overflow-hidden rounded-3xl border border-sand shadow-card aspect-[4/3]">
                <img
                  src="/images/about-studio.jpg"
                  alt="Lumière Atelier Reception Lounge"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -right-4 sm:right-6 rounded-2xl border border-sand bg-cream-50 px-6 py-4 shadow-soft">
                <p className="font-serif text-3xl font-semibold text-rosegold-600">Est. 2019</p>
                <p className="text-xs uppercase tracking-[0.14em] text-espresso-500">Artistry &amp; Serenity</p>
              </div>
            </div>

            <div className="lg:pl-6">
              <p className="section-eyebrow mb-3">
                <span className="h-px w-6 bg-rosegold-400" />
                The Atelier Philosophy
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-medium text-espresso-900 leading-tight">
                A quiet luxury retreat designed around <span className="italic text-rosegold-600">your</span> glow.
              </h2>
              <p className="mt-5 text-base text-espresso-600 leading-relaxed">
                {salonInfo.about_story ||
                  'Every visit begins with an unhurried consultation over herbal tea. Whether preparing for your bridal celebration or taking an afternoon solely for yourself, our specialists honor your natural beauty with gentle, luminous techniques.'}
              </p>
              <div className="mt-7 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-cream-100 border border-sand/70 p-4">
                  <p className="font-serif text-2xl font-semibold text-espresso-900">100%</p>
                  <p className="text-xs text-espresso-500 mt-0.5">Sanitized &amp; Private Suites</p>
                </div>
                <div className="rounded-2xl bg-cream-100 border border-sand/70 p-4">
                  <p className="font-serif text-2xl font-semibold text-espresso-900">Bridal</p>
                  <p className="text-xs text-espresso-500 mt-0.5">Custom Trials &amp; Saree Draping</p>
                </div>
              </div>
              <Link to="/about" className="btn-dark mt-8">
                Discover Our Story
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Master Specialists */}
      <section className="py-20 lg:py-24 bg-cream-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Our Artisans"
            title="Meet Our Senior Specialists"
            subtitle="Choose your preferred beautician when reserving your appointment for a deeply personalized experience."
          />

          <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {beauticians.map((b) => (
              <BeauticianCard key={b.id} beautician={b} />
            ))}
          </div>
        </div>
      </section>

      {/* Offers Highlight Banner */}
      {offers.length > 0 && (
        <section className="py-16 bg-gradient-to-r from-espresso-900 via-espresso-800 to-rosegold-700 text-cream-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-xl text-center lg:text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-400">
                Seasonal Privileges
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-medium">
                {topOffer.title}
              </h2>
              <p className="mt-2 text-sm text-cream-200/85">{topOffer.description}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <div className="rounded-full border border-dashed border-champagne-400/80 bg-white/10 px-6 py-3 text-sm font-semibold tracking-[0.2em]">
                {topOffer.code}
              </div>
              <Link to="/offers" className="btn-primary bg-cream-50 text-espresso-900 hover:bg-blush-100 shadow-none">
                View All Offers
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Client Testimonials */}
      {reviews.length > 0 && (
        <section className="py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Guest Love"
              title="Words From Our Cherished Clients"
              subtitle="Verified reflections from guests who experienced our hair, skin, and bridal services."
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="luxury-card flex flex-col justify-between p-6 bg-cream-50/70"
                >
                  <div>
                    <RatingStars rating={rev.rating} />
                    <p className="mt-4 font-serif text-lg italic leading-relaxed text-espresso-800">
                      “{rev.comment}”
                    </p>
                  </div>
                  <div className="mt-5 border-t border-sand/70 pt-3">
                    <p className="text-sm font-semibold text-espresso-900">{rev.customer_name}</p>
                    <p className="text-xs text-rosegold-600">{rev.service_name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-b from-blush-50/70 to-cream-100">
        <div className="mx-auto max-w-3xl px-4 text-center">
          <p className="section-eyebrow justify-center mb-3">
            <span className="h-px w-6 bg-rosegold-400" />
            Ready to Glow?
            <span className="h-px w-6 bg-rosegold-400" />
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl font-medium text-espresso-900">
            Reserve your moment of serene beauty today.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-espresso-500">
            Browse real-time stylist availability, apply exclusive offers, and receive instant confirmation—with seamless rescheduling anytime.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/book" className="btn-primary px-9 py-3.5">
              Book Your Appointment
            </Link>
            <Link to="/contact" className="btn-secondary px-8 py-3.5">
              Speak With Concierge
            </Link>
          </div>
          {services[0] && (
            <p className="mt-6 text-xs text-espresso-400">
              Rituals starting from {formatCurrency(350)} · Flexible Cash &amp; Online Payments
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
