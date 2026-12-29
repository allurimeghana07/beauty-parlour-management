import { Link } from 'react-router-dom';
import { Sparkles, MapPin, Phone, Mail, Clock, Instagram, Facebook } from 'lucide-react';
import { useSalon } from '../context/SalonContext';

export default function Footer() {
  const { salonInfo } = useSalon();
  return (
    <footer className="border-t border-sand bg-espresso-900 text-cream-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-rosegold-400/50 bg-espresso-800 text-champagne-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold text-cream-50">
                  {salonInfo.salon_name}
                </p>
                <p className="text-[9px] uppercase tracking-[0.25em] text-rosegold-400">
                  Beauty Sanctuary
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-cream-300/80 leading-relaxed">
              {salonInfo.tagline}. Crafted rituals in hair, skin, bridal couture, and holistic self-care.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={salonInfo.instagram_url || '#'}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso-700 text-cream-200 hover:border-rosegold-400 hover:text-rosegold-400 transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href={salonInfo.facebook_url || '#'}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-espresso-700 text-cream-200 hover:border-rosegold-400 hover:text-rosegold-400 transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="font-serif text-xl text-cream-50 mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-cream-300/80">
              <li><Link to="/services" className="hover:text-rosegold-400 transition-colors">All Services</Link></li>
              <li><Link to="/beauticians" className="hover:text-rosegold-400 transition-colors">Our Specialists</Link></li>
              <li><Link to="/offers" className="hover:text-rosegold-400 transition-colors">Exclusive Offers</Link></li>
              <li><Link to="/about" className="hover:text-rosegold-400 transition-colors">About Our Atelier</Link></li>
              <li><Link to="/book" className="hover:text-rosegold-400 transition-colors">Book an Appointment</Link></li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h4 className="font-serif text-xl text-cream-50 mb-4">Portals</h4>
            <ul className="space-y-2.5 text-sm text-cream-300/80">
              <li><Link to="/login" className="hover:text-rosegold-400 transition-colors">Client Sign In</Link></li>
              <li><Link to="/register" className="hover:text-rosegold-400 transition-colors">Create Account</Link></li>
              <li><Link to="/customer/appointments" className="hover:text-rosegold-400 transition-colors">My Appointments</Link></li>
              <li><Link to="/beautician/dashboard" className="hover:text-rosegold-400 transition-colors">Beautician Workspace</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-rosegold-400 transition-colors">Admin Management</Link></li>
            </ul>
          </div>

          {/* Visit */}
          <div>
            <h4 className="font-serif text-xl text-cream-50 mb-4">Visit Us</h4>
            <ul className="space-y-3 text-sm text-cream-300/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-rosegold-400 mt-0.5 shrink-0" />
                <span>{salonInfo.address}, {salonInfo.city}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-rosegold-400 shrink-0" />
                <span>{salonInfo.phone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-rosegold-400 shrink-0" />
                <span>{salonInfo.email}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-rosegold-400 shrink-0" />
                <span>{salonInfo.working_days}: 9:00 AM – 8:00 PM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-espresso-800 pt-6 text-xs text-cream-300/60">
          <p>© {new Date().getFullYear()} {salonInfo.salon_name}. All rights reserved.</p>
          <p>Crafted with care for modern luxury beauty sanctuaries.</p>
        </div>
      </div>
    </footer>
  );
}
