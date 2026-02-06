import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Users, Percent, Calendar, Award } from 'lucide-react';
import { tenantFetch } from '../../utils/tenantApi';

interface AnalyticsData {
  occupancyRate: number;
  occupancyTrend: number;
  adr: number; // Average Daily Rate
  adrTrend: number;
  revPAR: number; // Revenue Per Available Room
  revPARTrend: number;
  totalRevenue: number;
  revenueTrend: number;
  totalBookings: number;
  bookingsTrend: number;
  avgStayLength: number;
  directBookingsPercent: number;
  topRoom: string;
  topRoomBookings: number;
}

export function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    loadAnalytics();
  }, [period]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const response = await tenantFetch(`/villa/admin/analytics?period=${period}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('villa-admin-token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data.analytics);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C9A45C]"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="text-center py-12 text-gray-500">
        No analytics data available
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex justify-end gap-2">
        <button
          onClick={() => setPeriod('7d')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            period === '7d'
              ? 'bg-[#C9A45C] text-white'
              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          Last 7 Days
        </button>
        <button
          onClick={() => setPeriod('30d')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            period === '30d'
              ? 'bg-[#C9A45C] text-white'
              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          Last 30 Days
        </button>
        <button
          onClick={() => setPeriod('90d')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            period === '90d'
              ? 'bg-[#C9A45C] text-white'
              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          Last 90 Days
        </button>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Occupancy Rate"
          value={`${analytics.occupancyRate.toFixed(1)}%`}
          trend={analytics.occupancyTrend}
          icon={<Percent className="w-5 h-5" />}
          color="emerald"
        />
        
        <MetricCard
          title="Average Daily Rate"
          value={`$${analytics.adr.toFixed(0)}`}
          trend={analytics.adrTrend}
          icon={<DollarSign className="w-5 h-5" />}
          color="blue"
        />
        
        <MetricCard
          title="RevPAR"
          value={`$${analytics.revPAR.toFixed(0)}`}
          trend={analytics.revPARTrend}
          icon={<TrendingUp className="w-5 h-5" />}
          color="purple"
          tooltip="Revenue Per Available Room"
        />
        
        <MetricCard
          title="Total Revenue"
          value={`$${analytics.totalRevenue.toLocaleString()}`}
          trend={analytics.revenueTrend}
          icon={<DollarSign className="w-5 h-5" />}
          color="gold"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900">{analytics.totalBookings}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendComponent value={analytics.bookingsTrend} />
            <span className="text-gray-500">vs previous period</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
              <Calendar className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Avg Stay Length</p>
              <p className="text-2xl font-bold text-gray-900">{analytics.avgStayLength.toFixed(1)} nights</p>
            </div>
          </div>
          <p className="text-sm text-gray-500">Average guest stay duration</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
              <Award className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Direct Bookings</p>
              <p className="text-2xl font-bold text-gray-900">{analytics.directBookingsPercent.toFixed(0)}%</p>
            </div>
          </div>
          <p className="text-sm text-gray-500">Bookings via website (no OTA fees)</p>
        </div>
      </div>

      {/* Top Performing Room */}
      <div className="bg-gradient-to-br from-[#C9A45C] to-[#B8934D] rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm mb-1">🏆 Top Performing Room</p>
            <h3 className="text-2xl font-bold">{analytics.topRoom}</h3>
            <p className="text-white/90 mt-2">{analytics.topRoomBookings} bookings this period</p>
          </div>
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <Award className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Key Insights */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">💡 Key Insights</h3>
        <div className="space-y-3">
          {analytics.occupancyRate > 80 && (
            <InsightItem
              text="High occupancy! Consider raising prices for peak dates."
              type="success"
            />
          )}
          {analytics.occupancyRate < 50 && (
            <InsightItem
              text="Low occupancy. Consider running a promotion or adjusting pricing."
              type="warning"
            />
          )}
          {analytics.directBookingsPercent > 70 && (
            <InsightItem
              text={`Excellent! ${analytics.directBookingsPercent.toFixed(0)}% direct bookings means lower commission fees.`}
              type="success"
            />
          )}
          {analytics.avgStayLength < 2 && (
            <InsightItem
              text="Short average stay. Consider offering multi-night discounts."
              type="info"
            />
          )}
          {analytics.adrTrend > 5 && (
            <InsightItem
              text={`ADR increased by ${analytics.adrTrend.toFixed(1)}% - pricing strategy is working!`}
              type="success"
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string;
  trend: number;
  icon: React.ReactNode;
  color: 'emerald' | 'blue' | 'purple' | 'gold';
  tooltip?: string;
}

function MetricCard({ title, value, trend, icon, color, tooltip }: MetricCardProps) {
  const colorClasses = {
    emerald: 'bg-emerald-100 text-emerald-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    gold: 'bg-[#C9A45C]/10 text-[#C9A45C]',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>
          {icon}
        </div>
        <TrendComponent value={trend} />
      </div>
      
      <h3 className="text-sm text-gray-600 mb-1" title={tooltip}>
        {title}
        {tooltip && <span className="ml-1 text-gray-400">ℹ️</span>}
      </h3>
      <p className="text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function TrendComponent({ value }: { value: number }) {
  const isPositive = value > 0;
  const isNeutral = value === 0;
  
  if (isNeutral) {
    return <span className="text-sm text-gray-500">—</span>;
  }
  
  return (
    <div className={`flex items-center gap-1 text-sm font-medium ${
      isPositive ? 'text-emerald-600' : 'text-red-600'
    }`}>
      {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
      <span>{Math.abs(value).toFixed(1)}%</span>
    </div>
  );
}

interface InsightItemProps {
  text: string;
  type: 'success' | 'warning' | 'info';
}

function InsightItem({ text, type }: InsightItemProps) {
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };

  return (
    <div className={`border-l-4 pl-4 py-2 ${styles[type]}`}>
      <p className="text-sm">{text}</p>
    </div>
  );
}
