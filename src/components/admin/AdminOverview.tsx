import * as React from 'react';
import { useEffect, useState } from 'react';
import { projectId } from '../../utils/supabase/info';
import { Users, HelpCircle, FileText, TrendingUp, AlertCircle, Clock } from 'lucide-react';
import { tenantFetch } from '../../utils/tenantApi';

interface Stats {
  total_clients: number;
  open_tickets: number;
  overdue_invoices: number;
  upcoming_renewals: number;
}

interface RecentActivity {
  id: string;
  type: string;
  description: string;
  created_at: string;
}

interface AdminOverviewProps {
  session: any;
  onNavigate: (tab: 'overview' | 'clients' | 'tickets' | 'invoices' | 'products') => void;
}

export function AdminOverview({ session, onNavigate }: AdminOverviewProps) {
  const [stats, setStats] = useState<Stats>({
    total_clients: 0,
    open_tickets: 0,
    overdue_invoices: 0,
    upcoming_renewals: 0,
  });
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverviewData();
  }, []);

  const fetchOverviewData = async () => {
    try {
      const [statsRes, activitiesRes] = await Promise.all([
        tenantFetch(`/admin/stats`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }),
        tenantFetch(`/admin/activities`, {
          headers: { Authorization: `Bearer ${session.access_token}` },
        }),
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data.stats);
      }

      if (activitiesRes.ok) {
        const data = await activitiesRes.json();
        setActivities(data.activities || []);
      }
    } catch (error) {
      console.error('Error fetching overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading dashboard...</div>;
  }

  const statCards = [
    {
      label: 'Total Clients',
      value: stats.total_clients,
      icon: Users,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      label: 'Open Tickets',
      value: stats.open_tickets,
      icon: HelpCircle,
      color: 'bg-purple-100 text-purple-600',
    },
    {
      label: 'Overdue Invoices',
      value: stats.overdue_invoices,
      icon: FileText,
      color: 'bg-red-100 text-red-600',
    },
    {
      label: 'Renewals (30 days)',
      value: stats.upcoming_renewals,
      icon: Clock,
      color: 'bg-orange-100 text-orange-600',
    },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-gray-900">Dashboard Overview</h2>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 mb-1">{stat.label}</p>
                  <p className="text-gray-900">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-gray-900 mb-4">Recent Activity</h3>
        {activities.length === 0 ? (
          <p className="text-gray-600 text-center py-8">No recent activity</p>
        ) : (
          <div className="space-y-3">
            {activities.slice(0, 10).map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 p-3 border-l-4 border-blue-500 bg-blue-50 rounded"
              >
                <div className="flex-1">
                  <p className="text-gray-900">{activity.description}</p>
                  <p className="text-gray-600 text-sm mt-1">
                    {new Date(activity.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm p-6 text-white">
          <h3 className="mb-2">Need Attention</h3>
          <p className="text-blue-100 text-sm mb-4">
            {stats.open_tickets} tickets waiting for response
          </p>
          <button
            className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors"
            onClick={() => onNavigate('tickets')}
          >
            View Tickets
          </button>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-sm p-6 text-white">
          <h3 className="mb-2">Upcoming Renewals</h3>
          <p className="text-orange-100 text-sm mb-4">
            {stats.upcoming_renewals} services expiring soon
          </p>
          <button
            className="bg-white text-orange-600 px-4 py-2 rounded-lg hover:bg-orange-50 transition-colors"
            onClick={() => onNavigate('products')}
          >
            View Renewals
          </button>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg shadow-sm p-6 text-white">
          <h3 className="mb-2">Payment Due</h3>
          <p className="text-red-100 text-sm mb-4">
            {stats.overdue_invoices} overdue invoices
          </p>
          <button
            className="bg-white text-red-600 px-4 py-2 rounded-lg hover:bg-red-50 transition-colors"
            onClick={() => onNavigate('invoices')}
          >
            View Invoices
          </button>
        </div>
      </div>
    </div>
  );
}