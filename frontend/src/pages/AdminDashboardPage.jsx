import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarDays,
  Clock,
  CheckCircle2,
  IndianRupee,
  CalendarCheck,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, formatDate } from '../services/api';
import { LoadingSpinner, StatCard, StatusBadge } from '../components/UI';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService
      .getAdminDashboard()
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <DashboardLayout title="Admin Dashboard">
        <LoadingSpinner label="Compiling salon insights..." />
      </DashboardLayout>
    );
  }

  const k = data.kpis;

  return (
    <DashboardLayout
      title="Atelier Overview"
      subtitle="Real-time performance, bookings, and revenue insights."
      actions={
        <Link to="/admin/reports" className="btn-secondary py-2 px-4 text-xs">
          <BarChart3 className="h-3.5 w-3.5" /> Full Reports
        </Link>
      }
    >
      {/* KPI Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="xl:col-span-2">
          <StatCard
            icon={IndianRupee}
            label="Total Revenue"
            value={formatCurrency(k.total_revenue)}
            subtext="Verified paid transactions"
            accent="espresso"
          />
        </div>
        <StatCard icon={Users} label="Customers" value={k.total_customers} subtext={`${k.total_beauticians} stylists`} />
        <StatCard icon={CalendarDays} label="Appointments" value={k.total_appointments} subtext={`${k.today_appointments} today`} accent="champagne" />
        <StatCard icon={Clock} label="Pending" value={k.pending_appointments} subtext="Awaiting action" />
        <StatCard icon={CheckCircle2} label="Completed" value={k.completed_appointments} subtext={`${k.confirmed_appointments} confirmed`} accent="emerald" />
      </div>

      {/* Charts Row */}
      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 luxury-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif text-2xl font-medium text-espresso-900">Monthly Revenue</h2>
              <p className="text-xs text-espresso-500">Paid revenue trend across recent months</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthly_revenue}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#B87A79" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#B87A79" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DAD1" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6D544D' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6D544D' }} />
                <Tooltip
                  formatter={(val) => [formatCurrency(val), 'Revenue']}
                  contentStyle={{ borderRadius: 12, borderColor: '#E7DAD1', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#B87A79" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 luxury-card p-6">
          <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-1">Booking Status</h2>
          <p className="text-xs text-espresso-500 mb-4">Current appointment distribution</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.status_breakdown.filter((s) => s.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {data.status_breakdown
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E7DAD1', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs mt-2">
            {data.status_breakdown.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded-lg bg-cream-50 px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-espresso-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                  {s.name}
                </span>
                <span className="font-semibold text-espresso-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Popular Services & Recent Bookings */}
      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 luxury-card p-6">
          <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Popular Services</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.popular_services} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DAD1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6D544D' }} />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11, fill: '#3A2823' }} />
                <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E7DAD1', fontSize: 12 }} />
                <Bar dataKey="bookings" fill="#C98F8E" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 luxury-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-2xl font-medium text-espresso-900 flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-rosegold-500" />
              Recent Bookings
            </h2>
            <Link to="/admin/appointments" className="text-xs font-semibold text-rosegold-600 hover:underline flex items-center gap-1">
              Manage All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 pr-3">Client</th>
                  <th className="py-2.5 pr-3">Service</th>
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Total</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {data.recent_bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-cream-50/70">
                    <td className="py-3 pr-3 font-mono text-xs">{b.booking_code}</td>
                    <td className="py-3 pr-3 font-medium text-espresso-900">{b.customer_name}</td>
                    <td className="py-3 pr-3 text-xs text-espresso-600">{b.service_name}</td>
                    <td className="py-3 pr-3 text-xs text-espresso-500">{formatDate(b.appointment_date)}</td>
                    <td className="py-3 pr-3 font-semibold">{formatCurrency(b.total_price)}</td>
                    <td className="py-3"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
