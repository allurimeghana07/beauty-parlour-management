import { Link } from 'react-router-dom';
import { Award, Flower2, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SectionHeading } from '../components/UI';

export default function AboutPage() {
  const { salonInfo } = useSalon();
  return (
    <div className="bg-cream-100">
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="section-eyebrow mb-3">
                <span className="h-px w-6 bg-rosegold-400" />
                About {salonInfo.salon_name}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium text-espresso-900 leading-[1.08]">
                Where modern artistry meets serene <span className="italic text-rosegold-600">ritual</span>.
              </h1>
              <p className="mt-6 text-base text-espresso-600 leading-relaxed">
                {salonInfo.about_story ||
                  'Founded with a vision to elevate everyday beauty care into a tranquil luxury experience, Lumière Atelier brings together master hair stylists, bridal artists, and certified skin therapists under one sunlit roof.'}
              </p>
              <p className="mt-4 text-base text-espresso-600 leading-relaxed">
                Every treatment uses thoughtfully sourced, ammonia-free, botanical-rich formulations tailored to your unique skin and hair profile.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/services" className="btn-primary">Explore Services</Link>
                <Link to="/beauticians" className="btn-secondary">Meet Our Team</Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="overflow-hidden rounded-t-full rounded-b-3xl border-4 border-white shadow-card aspect-[3/4]">
                <img src="/images/about-studio.jpg" alt="Atelier Lounge" className="h-full w-full object-cover" />
              </div>
              <div className="mt-10 overflow-hidden rounded-3xl border-4 border-white shadow-card aspect-[3/4]">
                <img src="/images/service-facial.jpg" alt="Serene Facial" className="h-full w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white border-y border-sand/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Our Values"
            title="The Standards We Live By"
          />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Flower2, title: 'Gentle Botanicals', desc: 'Clean, skin-loving ingredients selected for luminous, long-term health.' },
              { icon: ShieldCheck, title: 'Hospital-Grade Hygiene', desc: 'Single-use disposables and sterilized implements before every single client.' },
              { icon: Award, title: 'Continuous Mastery', desc: 'Our stylists train annually in Parisian cutting and modern bridal techniques.' },
              { icon: Heart, title: 'Unhurried Warmth', desc: 'Every appointment is blocked generously so you never feel rushed.' },
            ].map((v) => (
              <div key={v.title} className="luxury-card p-6 bg-cream-50/60">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush-50 border border-blush-200 text-rosegold-600 mb-4">
                  <v.icon className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-2xl text-espresso-900">{v.title}</h3>
                <p className="mt-2 text-sm text-espresso-500 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 text-center">
        <div className="mx-auto max-w-2xl px-4">
          <Sparkles className="h-7 w-7 text-rosegold-500 mx-auto mb-3" />
          <h2 className="font-serif text-3xl sm:text-4xl text-espresso-900">
            Cancellation &amp; Booking Care
          </h2>
          <p className="mt-4 text-sm sm:text-base text-espresso-600 leading-relaxed">
            {salonInfo.cancellation_policy}
          </p>
        </div>
      </section>
    </div>
  );
}
