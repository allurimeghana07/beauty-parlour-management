import { useState, useEffect } from 'react';
import { apiService } from '../services/api';
import BeauticianCard from '../components/BeauticianCard';
import { LoadingSpinner, SectionHeading } from '../components/UI';

export default function BeauticiansPage() {
  const [beauticians, setBeauticians] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService
      .getBeauticians()
      .then((res) => setBeauticians(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="py-14 lg:py-20 bg-cream-100 min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Master Artisans"
          title="Our Beauticians &amp; Specialists"
          subtitle="Each specialist brings years of studio craft, warm hospitality, and personalized attention to every appointment."
        />

        {loading ? (
          <LoadingSpinner label="Introducing our team..." />
        ) : (
          <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {beauticians.map((b) => (
              <BeauticianCard key={b.id} beautician={b} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
