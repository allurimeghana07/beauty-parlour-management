import { useState, useEffect, useCallback } from 'react';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { apiService } from '../services/api';
import ServiceCard from '../components/ServiceCard';
import { EmptyState, LoadingSpinner, SectionHeading } from '../components/UI';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    apiService
      .getCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const params = { sort };
      if (search.trim()) params.search = search.trim();
      if (selectedCat) params.category_id = selectedCat;
      const { data } = await apiService.getServices(params);
      setServices(data || []);
    } catch {
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, [search, selectedCat, sort]);

  useEffect(() => {
    const timer = setTimeout(loadServices, 220);
    return () => clearTimeout(timer);
  }, [loadServices]);

  return (
    <div className="py-14 lg:py-20 bg-cream-100 min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Treatment Menu"
          title="Bespoke Beauty &amp; Spa Services"
          subtitle="Explore our complete menu of hair artistry, radiant facials, bridal transformations, nail care, and traditional styling."
        />

        {/* Filter Bar */}
        <div className="mt-12 luxury-card p-5 sm:p-6">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-espresso-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search facial, bridal makeup, hair spa, saree draping..."
                className="luxury-input pl-11"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SlidersHorizontal className="h-4 w-4 text-espresso-500" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="luxury-input py-2.5 w-auto pr-8"
              >
                <option value="featured">Featured First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="duration">Shortest Duration</option>
                <option value="name">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Category Pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCat('')}
              className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all ${
                selectedCat === ''
                  ? 'bg-rosegold-500 text-white shadow-glow'
                  : 'bg-cream-100 text-espresso-700 hover:bg-blush-50 border border-sand'
              }`}
            >
              All Rituals
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(String(cat.id))}
                className={`rounded-full px-4 py-2 text-xs font-semibold tracking-wide transition-all ${
                  String(selectedCat) === String(cat.id)
                    ? 'bg-rosegold-500 text-white shadow-glow'
                    : 'bg-cream-100 text-espresso-700 hover:bg-blush-50 border border-sand'
                }`}
              >
                {cat.name}
                <span className="ml-1.5 opacity-70">({cat.service_count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        <div className="mt-10">
          {loading ? (
            <LoadingSpinner label="Loading treatment menu..." />
          ) : services.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No matching services found"
              description="Try clearing your search or choosing another category to explore our full menu."
              action={
                <button
                  onClick={() => {
                    setSearch('');
                    setSelectedCat('');
                  }}
                  className="btn-secondary"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <p className="mb-6 text-xs font-medium uppercase tracking-[0.14em] text-espresso-500">
                Showing {services.length} curated {services.length === 1 ? 'service' : 'services'}
              </p>
              <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => (
                  <ServiceCard key={svc.id} service={svc} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
