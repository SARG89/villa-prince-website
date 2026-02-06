/**
 * E3.1: REAL-TIME MONITORING & ALERTS DASHBOARD
 * 
 * Comprehensive system monitoring interface with:
 * - Live health status
 * - Performance metrics
 * - Alert configuration
 * - Incident management
 * - Real-time charts
 */

import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  Zap,
  Server,
  Database,
  HardDrive,
  Bell,
  Plus,
  X,
  Play,
  Pause,
  Check
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface MonitoringDashboardProps {
  apiUrl: string;
  authToken: string;
}

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  checks: {
    database: CheckResult;
    api: CheckResult;
    storage: CheckResult;
  };
  metrics: {
    responseTime: number;
    errorRate: number;
    activeConnections: number;
  };
}

interface CheckResult {
  status: 'pass' | 'fail';
  responseTime?: number;
  error?: string;
  lastChecked: string;
}

interface MonitoringStats {
  uptime: number;
  averageResponseTime: number;
  errorRate: number;
  totalRequests: number;
  totalErrors: number;
  activeIncidents: number;
  alertsTriggered: number;
}

interface Alert {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  metricType: string;
  condition: 'greater_than' | 'less_than' | 'equals';
  threshold: number;
  duration: number;
  channels: string[];
  lastTriggered?: string;
  triggerCount: number;
}

interface Incident {
  id: string;
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'open' | 'investigating' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
  affectedServices: string[];
}

interface Metric {
  timestamp: string;
  metricType: string;
  value: number;
  unit: string;
}

export function MonitoringDashboard({ apiUrl, authToken }: MonitoringDashboardProps) {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<MonitoringStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);

  useEffect(() => {
    fetchAll();
    
    if (autoRefresh) {
      const interval = setInterval(fetchAll, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [autoRefresh]);

  const fetchAll = async () => {
    await Promise.all([
      fetchHealth(),
      fetchStats(),
      fetchAlerts(),
      fetchIncidents(),
      fetchMetrics()
    ]);
  };

  const fetchHealth = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/health`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch health');
      const data = await response.json();
      setHealth(data.health);
    } catch (error) {
      console.error('Error fetching health:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/stats`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch stats');
      const data = await response.json();
      setStats(data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchAlerts = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/alerts`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  };

  const fetchIncidents = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/incidents?status=open`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch incidents');
      const data = await response.json();
      setIncidents(data.incidents || []);
    } catch (error) {
      console.error('Error fetching incidents:', error);
    }
  };

  const fetchMetrics = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/metrics?minutes=60&type=api_latency`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error('Failed to fetch metrics');
      const data = await response.json();
      setMetrics(data.metrics || []);
    } catch (error) {
      console.error('Error fetching metrics:', error);
    }
  };

  const toggleAlert = async (alertId: string, enabled: boolean) => {
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/alerts/${alertId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ enabled })
      });
      if (!response.ok) throw new Error('Failed to toggle alert');
      await fetchAlerts();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resolveIncident = async (incidentId: string) => {
    const note = prompt('Add resolution note (optional):');
    
    try {
      const response = await fetch(`${apiUrl}/admin/monitoring/incidents/${incidentId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ note })
      });
      if (!response.ok) throw new Error('Failed to resolve incident');
      await fetchIncidents();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const formatUptime = (seconds: number): string => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'pass':
        return 'text-emerald-600 bg-emerald-100 border-emerald-200';
      case 'degraded':
      case 'warning':
        return 'text-amber-600 bg-amber-100 border-amber-200';
      case 'unhealthy':
      case 'fail':
      case 'critical':
        return 'text-red-600 bg-red-100 border-red-200';
      default:
        return 'text-gray-600 bg-gray-100 border-gray-200';
    }
  };

  const chartData = metrics
    .slice(0, 20)
    .reverse()
    .map(m => ({
      time: new Date(m.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      value: m.value
    }));

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#10403B]">System Monitoring</h3>
          <p className="text-sm text-gray-500 mt-1">
            Real-time health and performance metrics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
              autoRefresh
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                : 'bg-gray-100 text-gray-700 border border-gray-300'
            }`}
          >
            {autoRefresh ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            Auto-refresh
          </button>
          <button
            onClick={fetchAll}
            className="px-4 py-2 bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors"
          >
            Refresh Now
          </button>
        </div>
      </div>

      {/* System Status Overview */}
      {health && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${getStatusColor(health.status)}`}>
                {health.status === 'healthy' ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  <AlertTriangle className="w-6 h-6" />
                )}
              </div>
              <div>
                <div className="text-xl font-bold text-[#10403B] capitalize">{health.status}</div>
                <div className="text-sm text-gray-500">System Status</div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-bold text-[#10403B]">{formatUptime(health.uptime)}</div>
              <div className="text-sm text-gray-500">Uptime</div>
            </div>
          </div>

          {/* Health Checks */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <HealthCheckCard
              icon={<Database className="w-5 h-5" />}
              title="Database"
              check={health.checks.database}
            />
            <HealthCheckCard
              icon={<Server className="w-5 h-5" />}
              title="API"
              check={health.checks.api}
            />
            <HealthCheckCard
              icon={<HardDrive className="w-5 h-5" />}
              title="Storage"
              check={health.checks.storage}
            />
          </div>
        </div>
      )}

      {/* Key Metrics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <MetricCard
            icon={<TrendingUp className="w-5 h-5" />}
            title="Uptime"
            value={`${stats.uptime.toFixed(2)}%`}
            color="emerald"
          />
          <MetricCard
            icon={<Zap className="w-5 h-5" />}
            title="Avg Response Time"
            value={`${stats.averageResponseTime.toFixed(0)}ms`}
            color="blue"
          />
          <MetricCard
            icon={<AlertTriangle className="w-5 h-5" />}
            title="Error Rate"
            value={`${stats.errorRate.toFixed(2)}%`}
            color="amber"
          />
          <MetricCard
            icon={<Activity className="w-5 h-5" />}
            title="Total Requests"
            value={stats.totalRequests.toLocaleString()}
            color="purple"
          />
        </div>
      )}

      {/* Response Time Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h4 className="font-bold text-[#10403B] mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            API Response Time (Last Hour)
          </h4>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="time" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis stroke="#6b7280" tick={{ fontSize: 12 }} label={{ value: 'ms', angle: -90, position: 'insideLeft' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
              />
              <Line type="monotone" dataKey="value" stroke="#10403B" strokeWidth={2} dot={{ fill: '#10403B', r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Active Incidents */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-[#10403B] flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Active Incidents ({incidents.length})
          </h4>
          <button
            onClick={() => setShowIncidentModal(true)}
            className="px-3 py-1 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Report Incident
          </button>
        </div>

        {incidents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
            <p>No active incidents. All systems operational!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((incident) => (
              <div key={incident.id} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(incident.severity)}`}>
                        {incident.severity}
                      </span>
                      <span className="font-medium text-gray-900">{incident.title}</span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{incident.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Created: {new Date(incident.createdAt).toLocaleString()}</span>
                      <span>Services: {incident.affectedServices.join(', ')}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => resolveIncident(incident.id)}
                    className="px-3 py-1 text-sm bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                  >
                    Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Alerts Configuration */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-bold text-[#10403B] flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Alert Rules ({alerts.length})
          </h4>
          <button
            onClick={() => setShowAlertModal(true)}
            className="px-3 py-1 text-sm bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Add Alert
          </button>
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No alert rules configured
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-medium text-gray-900 mb-1">{alert.name}</div>
                  <div className="text-sm text-gray-600 mb-2">{alert.description}</div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Metric: {alert.metricType}</span>
                    <span>Condition: {alert.condition.replace('_', ' ')} {alert.threshold}</span>
                    {alert.lastTriggered && (
                      <span>Last triggered: {new Date(alert.lastTriggered).toLocaleString()}</span>
                    )}
                    <span>Triggers: {alert.triggerCount}</span>
                  </div>
                </div>
                <button
                  onClick={() => toggleAlert(alert.id, !alert.enabled)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    alert.enabled
                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {alert.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simple Alert Modal */}
      {showAlertModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-[#10403B] mb-4">Create Alert</h3>
            <p className="text-sm text-gray-600 mb-4">
              Alert configuration requires manual setup. Please contact system administrator.
            </p>
            <button
              onClick={() => setShowAlertModal(false)}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Simple Incident Modal */}
      {showIncidentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-[#10403B] mb-4">Report Incident</h3>
            <p className="text-sm text-gray-600 mb-4">
              Incident reporting requires manual setup. Please contact system administrator.
            </p>
            <button
              onClick={() => setShowIncidentModal(false)}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Health Check Card
function HealthCheckCard({ icon, title, check }: { icon: React.ReactNode; title: string; check: CheckResult }) {
  const statusColor = getStatusColor(check.status);
  
  return (
    <div className="border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${statusColor}`}>
          {icon}
        </div>
        <div>
          <div className="font-medium text-gray-900">{title}</div>
          <div className="text-xs text-gray-500 capitalize">{check.status}</div>
        </div>
      </div>
      {check.responseTime !== undefined && (
        <div className="text-sm text-gray-600">
          Response: {check.responseTime.toFixed(0)}ms
        </div>
      )}
      {check.error && (
        <div className="text-xs text-red-600 mt-2">{check.error}</div>
      )}
    </div>
  );
}

// Metric Card
function MetricCard({ 
  icon, 
  title, 
  value, 
  color 
}: { 
  icon: React.ReactNode; 
  title: string; 
  value: string; 
  color: 'emerald' | 'blue' | 'amber' | 'purple';
}) {
  const colorClasses = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200'
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className={`w-10 h-10 rounded-lg border flex items-center justify-center mb-3 ${colorClasses[color]}`}>
        {icon}
      </div>
      <div className="text-2xl font-bold text-[#10403B] mb-1">{value}</div>
      <div className="text-sm text-gray-600">{title}</div>
    </div>
  );
}

function getStatusColor(status: string) {
  switch (status) {
    case 'healthy':
    case 'pass':
      return 'text-emerald-600 bg-emerald-100 border-emerald-200';
    case 'degraded':
    case 'warning':
      return 'text-amber-600 bg-amber-100 border-amber-200';
    case 'unhealthy':
    case 'fail':
    case 'critical':
      return 'text-red-600 bg-red-100 border-red-200';
    default:
      return 'text-gray-600 bg-gray-100 border-gray-200';
  }
}
