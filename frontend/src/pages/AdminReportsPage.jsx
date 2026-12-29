import { useState, useEffect } from 'react';
import { Download, IndianRupee, Tag, Star, MessageSquare } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner, RatingStars, StatCard } from '../components/UI';

export default function AdminReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiService
      .getAdminReports()
      .then((res) => setReports(res.data))
      .finally(() => setLoading(false));
  }, []);

  const handleExportCsv = async () => {
    try {
      const res = await apiService.exportReportsCsv();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'lumiere_appointments_report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('CSV report downloaded!');
    } catch {
      toast.error('Export failed.');
    }
  };

  if (loading || !reports) {
    return (
      <DashboardLayout title="Reports & Analytics">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Reports & Analytics"
      subtitle="Revenue breakdown, specialist performance, and exportable statements."
      actions={
        <button onClick={handleExportCsv} className="btn-primary py-2.5 px-5 text-xs uppercase tracking-wider">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      }
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={IndianRupee} label="Gross Paid Revenue" value={formatCurrency(reports.summary.gross_paid_revenue)} accent="espresso" />
        <StatCard icon={Tag} label="Discounts Applied" value={formatCurrency(reports.summary.total_discounts_given)} accent="champagne" />
        <StatCard icon={Star} label="Average Rating" value={`${reports.summary.average_rating} / 5`} accent="rose" />
        <StatCard icon={MessageSquare} label="Client Reviews" value={reports.summary.total_reviews} accent="emerald" />
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 luxury-card p-6">
          <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Revenue by Service</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports.service_revenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DAD1" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#543E38' }} interval={0} angle={-18} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11, fill: '#543E38' }} />
                <Tooltip formatter={(v) => [formatCurrency(v), 'Revenue']} contentStyle={{ borderRadius: 12, borderColor: '#E7DAD1' }} />
                <Bar dataKey="revenue" fill="#B87A79" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 luxury-card p-6">
          <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Payment Channels</h2>
          <div className="space-y-3">
            {reports.payment_methods.map((pm) => (
              <div key={pm.method} className="flex items-center justify-between rounded-2xl bg-cream-50 border border-sand p-4">
                <div>
                  <p className="font-semibold text-sm text-espresso-900">{pm.method}</p>
                  <p className="text-xs text-espresso-500">{pm.count} paid transactions</p>
                </div>
                <span className="font-serif text-2xl font-semibold text-rosegold-600">
                  {formatCurrency(pm.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Beautician Leaderboard */}
      <div className="mt-7 luxury-card p-6">
        <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-4">Beautician Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-sand text-[11px] uppercase tracking-wider text-espresso-500">
                <th className="py-3 pr-4">Specialist</th>
                <th className="py-3 pr-4">Specialty</th>
                <th className="py-3 pr-4">Total Bookings</th>
                <th className="py-3 pr-4">Completed</th>
                <th className="py-3 pr-4">Rating</th>
                <th className="py-3 text-right">Generated Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {reports.beautician_performance.map((b) => (
                <tr key={b.id}>
                  <td className="py-3.5 pr-4 font-semibold text-espresso-900">{b.name}</td>
                  <td className="py-3.5 pr-4 text-xs text-espresso-600">{b.specialty}</td>
                  <td className="py-3.5 pr-4">{b.total_bookings}</td>
                  <td className="py-3.5 pr-4">{b.completed}</td>
                  <td className="py-3.5 pr-4"><RatingStars rating={b.rating} showValue /></td>
                  <td className="py-3.5 text-right font-serif text-xl font-semibold text-rosegold-600">
                    {formatCurrency(b.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
