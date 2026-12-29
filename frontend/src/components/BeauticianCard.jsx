import { Link } from 'react-router-dom';
import { Award, ArrowRight } from 'lucide-react';
import { RatingStars } from './UI';

export default function BeauticianCard({ beautician }) {
  return (
    <div className="luxury-card group overflow-hidden text-center hover:shadow-card hover:-translate-y-1">
      <div className="relative mx-auto mt-6 h-56 w-48 overflow-hidden rounded-t-full rounded-b-2xl border border-sand/80 bg-cream-200">
        <img
          src={beautician.avatar_url || '/images/service-hair.jpg'}
          alt={beautician.full_name}
          className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
      </div>

      <div className="p-6">
        <h3 className="font-serif text-2xl font-medium text-espresso-900">
          {beautician.full_name}
        </h3>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-rosegold-600">
          {beautician.specialty}
        </p>

        <div className="mt-3 flex items-center justify-center gap-3 text-xs text-espresso-500">
          <span className="inline-flex items-center gap-1">
            <Award className="h-3.5 w-3.5 text-champagne-500" />
            {beautician.experience_years} yrs exp
          </span>
          <span className="text-sand">•</span>
          <RatingStars rating={beautician.rating} showValue />
        </div>

        {beautician.bio && (
          <p className="mt-3 text-sm text-espresso-500 line-clamp-2 leading-relaxed">
            {beautician.bio}
          </p>
        )}

        <Link
          to={`/book?beautician=${beautician.id}`}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-rosegold-400/60 bg-cream-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-espresso-800 transition-all hover:bg-rosegold-500 hover:border-rosegold-500 hover:text-white"
        >
          Book Specialist
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
