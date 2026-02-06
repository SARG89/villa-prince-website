/**
 * E1.3: ADVANCED ANALYTICS DASHBOARD UI
 * 
 * Enterprise-grade analytics interface with:
 * - Interactive charts (revenue trends, occupancy)
 * - KPI cards with comparisons
 * - Channel performance breakdown
 * - Guest demographics
 * - Export capabilities (CSV/JSON)
 * - Date range selector
 */

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  Users, 
  Home,
  Download,
  FileText,
  BarChart3,
  PieChart,
  Globe
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart as RechartsPie,
  Pie,
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

interface AdvancedAnalyticsProps {
  apiUrl: string;
  authToken: string;
}

interface AnalyticsReport {
  timeRange: {
    startDate: string;
    endDate: string;
  };
  metrics: {
    totalRevenue: number;
    confirmedRevenue: number;
    averageDailyRate: number;
    revenuePerAvailableRoom: number;
    occupancyRate: number;
    totalBookings: number;
    confirmedBookings: number;
    cancellationRate: number;
    averageStayLength: number;
  };
  trends: Array<{
    date: string;
    revenue: number;
    bookings: number;
    occupancy: number;
    adr: number;
  }>;
  channelPerformance: Array<{
    channel: string;
    bookings: number;
    revenue: number;
    percentage: number;
  }>;
  guestDemographics: Array<{
    country: string;
    count: number;
    revenue: number;
    percentage: number;
  }>;
  topPerformingRooms: Array<{
    wingName: string;
    bookings: number;
    revenue: number;
    occupancyRate: number;
  }>;
  forecast: {
    nextMonth: {
      predictedRevenue: number;
      predictedBookings: number;
      predictedOccupancy: number;
    };
  };
}

const COLORS = ['#10403B', '#C9A45C', '#4A9B8E', '#E8B86D', '#2C5F5D'];

export function AdvancedAnalyticsDashboard({ apiUrl, authToken }: AdvancedAnalyticsProps) {
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchReport();
  }, [dateRange]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/admin/analytics/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          totalRooms: 20
        })
      });

      if (!response.ok) throw new Error('Failed to fetch report');

      const data = await response.json();
      setReport(data.report);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format: 'csv' | 'json') => {
    try {
      const response = await fetch(`${apiUrl}/admin/analytics/export/${format}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          totalRooms: 20
        })
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `villa-prince-analytics-${dateRange.startDate}-${dateRange.endDate}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export report');
    }
  };

  if (loading && !report) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#10403B] mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="text-center py-12 text-gray-500">
        No data available
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => exportReport('csv')}
            className="px-4 py-2 bg-[#10403B] text-white rounded-lg text-sm font-medium hover:bg-[#0d332f] transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => exportReport('json')}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            Export JSON
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Revenue"
          value={`$${report.metrics.confirmedRevenue.toLocaleString()}`}
          icon={<DollarSign className="w-5 h-5" />}
          color="emerald"
          subtitle={`${report.metrics.confirmedBookings} confirmed bookings`}
        />
        
        <KPICard
          title="Occupancy Rate"
          value={`${report.metrics.occupancyRate.toFixed(1)}%`}
          icon={<Home className="w-5 h-5" />}
          color="blue"
          subtitle={`${report.metrics.totalBookings} total bookings`}
        />
        
        <KPICard
          title="ADR (Avg Daily Rate)"
          value={`$${report.metrics.averageDailyRate.toFixed(0)}`}
          icon={<TrendingUp className="w-5 h-5" />}
          color="amber"
          subtitle={`RevPAR: $${report.metrics.revenuePerAvailableRoom.toFixed(0)}`}
        />
        
        <KPICard
          title="Avg Stay Length"
          value={`${report.metrics.averageStayLength.toFixed(1)} nights`}
          icon={<Calendar className="w-5 h-5" />}
          color="purple"
          subtitle={`${report.metrics.cancellationRate.toFixed(1)}% cancellation rate`}
        />
      </div>

      {/* Forecast Card */}
      <div className="bg-gradient-to-r from-[#10403B] to-[#2C5F5D] rounded-2xl p-6 text-white">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Next Month Forecast</h3>
            <p className="text-white/70 text-sm">Predictive analytics based on trends</p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div>
            <div className="text-white/70 text-sm mb-1">Predicted Revenue</div>
            <div className="text-2xl font-bold">${report.forecast.nextMonth.predictedRevenue.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-white/70 text-sm mb-1">Predicted Bookings</div>
            <div className="text-2xl font-bold">{report.forecast.nextMonth.predictedBookings}</div>
          </div>
          <div>
            <div className="text-white/70 text-sm mb-1">Predicted Occupancy</div>
            <div className="text-2xl font-bold">{report.forecast.nextMonth.predictedOccupancy.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Revenue Trend Chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-[#10403B]" />
          <h3 className="font-bold text-lg text-[#10403B]">Revenue Trend</h3>
        </div>
        
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={report.trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="date" 
              stroke="#6b7280"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            />
            <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#fff', 
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              labelFormatter={(value) => new Date(value).toLocaleDateString()}
              formatter={(value: number) => `$${value.toFixed(0)}`}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="revenue" 
              stroke="#10403B" 
              strokeWidth={3}
              dot={{ fill: '#10403B', r: 4 }}
              name="Revenue"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Occupancy & ADR Chart */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="w-5 h-5 text-[#C9A45C]" />
          <h3 className="font-bold text-lg text-[#10403B]">Occupancy & ADR Trends</h3>
        </div>
        
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={report.trends}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="date" 
              stroke="#6b7280"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            />
            <YAxis yAxisId="left" stroke="#6b7280" tick={{ fontSize: 12 }} />
            <YAxis yAxisId="right" orientation="right" stroke="#6b7280" tick={{ fontSize: 12 }} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#fff', 
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '12px'
              }}
              labelFormatter={(value) => new Date(value).toLocaleDateString()}
            />
            <Legend />
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="occupancy" 
              stroke="#4A9B8E" 
              strokeWidth={2}
              dot={{ fill: '#4A9B8E', r: 3 }}
              name="Occupancy %"
            />
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="adr" 
              stroke="#C9A45C" 
              strokeWidth={2}
              dot={{ fill: '#C9A45C', r: 3 }}
              name="ADR ($)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Channel Performance & Demographics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Channel Performance */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <PieChart className="w-5 h-5 text-[#10403B]" />
            <h3 className="font-bold text-lg text-[#10403B]">Channel Performance</h3>
          </div>
          
          <div className="space-y-3">
            {report.channelPerformance.map((channel, index) => (
              <div key={channel.channel} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <div>
                    <div className="font-medium text-gray-900 capitalize">{channel.channel}</div>
                    <div className="text-sm text-gray-500">{channel.bookings} bookings</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#10403B]">${channel.revenue.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">{channel.percentage.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Guest Demographics */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Globe className="w-5 h-5 text-[#10403B]" />
            <h3 className="font-bold text-lg text-[#10403B]">Guest Demographics</h3>
          </div>
          
          <div className="space-y-3">
            {report.guestDemographics.slice(0, 5).map((demo, index) => (
              <div key={demo.country} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  >
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{demo.country}</div>
                    <div className="text-sm text-gray-500">{demo.count} guests</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-[#10403B]">${demo.revenue.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">{demo.percentage.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Performing Rooms */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Home className="w-5 h-5 text-[#10403B]" />
          <h3 className="font-bold text-lg text-[#10403B]">Top Performing Rooms</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Room</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Bookings</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Revenue</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Occupancy</th>
              </tr>
            </thead>
            <tbody>
              {report.topPerformingRooms.map((room, index) => (
                <tr key={room.wingName} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">{room.wingName}</span>
                    </div>
                  </td>
                  <td className="text-right py-3 px-4 text-gray-700">{room.bookings}</td>
                  <td className="text-right py-3 px-4 font-medium text-[#10403B]">
                    ${room.revenue.toLocaleString()}
                  </td>
                  <td className="text-right py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      room.occupancyRate >= 80 ? 'bg-emerald-100 text-emerald-700' :
                      room.occupancyRate >= 60 ? 'bg-blue-100 text-blue-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {room.occupancyRate.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// KPI Card Component
function KPICard({ 
  title, 
  value, 
  icon, 
  color, 
  subtitle 
}: { 
  title: string; 
  value: string; 
  icon: React.ReactNode; 
  color: 'emerald' | 'blue' | 'amber' | 'purple';
  subtitle?: string;
}) {
  const colorClasses = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200'
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      
      <div className="text-3xl font-bold text-[#10403B] mb-1">{value}</div>
      <div className="text-sm font-medium text-gray-600 mb-1">{title}</div>
      {subtitle && (
        <div className="text-xs text-gray-500">{subtitle}</div>
      )}
    </div>
  );
}
