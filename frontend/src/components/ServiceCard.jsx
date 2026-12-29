import { Link } from 'react-router-dom';
import { Clock, ArrowRight, Star } from 'lucide-react';
import { formatCurrency } from '../services/api';

export default function ServiceCard({ service }) {
  return (
    <div className="luxury-card group flex flex-col overflow-hidden hover:shadow-card hover:-translate-y-1">
      <Link to={`/services/${service.id}`} className="relative block aspect-[4/3] overflow-hidden bg-cream-200">
        <img
          src={service.image_url || '/images/service-facial.jpg'}
          alt={service.name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso-900/35 via-transparent to-transparent opacity-70" />
        {service.category_name && (
          <span className="absolute left-4 top-4 rounded-full border border-white/50 bg-white/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso-800 backdrop-blur-sm">
            {service.category_name}
          </span>
        )}
        {service.is_featured && (
          <span className="absolute right-4 top-4 rounded-full bg-rosegold-500/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white">
            Signature
          </span>
        )}
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-espresso-900/45 backdrop-blur-sm rounded-full px-2.5 py-1">
            <Clock className="h-3.5 w-3.5" />
            {service.duration_minutes} min
          </span>
          {Number(service.review_count || 0) > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium bg-espresso-900/45 backdrop-blur-sm rounded-full px-2.5 py-1">
              <Star className="h-3 w-3 fill-champagne-400 text-champagne-400" />
              {Number(service.average_rating).toFixed(1)}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <Link to={`/services/${service.id}`} className="group-hover:text-rosegold-600 transition-colors">
            <h3 className="font-serif text-2xl font-medium text-espresso-900 leading-tight">
              {service.name}
            </h3>
          </Link>
          <span className="font-serif text-xl font-semibold text-rosegold-600 shrink-0">
            {formatCurrency(service.price)}
          </span>
        </div>

        <p className="mt-2.5 text-sm text-espresso-500 leading-relaxed line-clamp-2 flex-1">
          {service.short_description || service.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-sand/70 pt-4">
          <Link
            to={`/services/${service.id}`}
            className="text-xs font-semibold uppercase tracking-[0.14em] text-espresso-600 hover:text-rosegold-600 transition-colors"
          >
            View Ritual
          </Link>
          <Link
            to={`/book?service=${service.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-4 py-2 text-xs font-semibold text-espresso-800 transition-all hover:bg-rosegold-500 hover:text-white"
          >
            Book Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
