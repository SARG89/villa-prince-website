/**
 * 🔍 SYSTEM VERIFICATION DASHBOARD
 * 
 * Beautiful, comprehensive system health monitoring
 */

import React, { useState, useEffect } from 'react';
import {
  Shield,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Database,
  Server,
  Zap,
  Lock,
  Activity,
  TrendingUp,
  Circle
} from 'lucide-react';

interface SystemVerificationDashboardProps {
  apiUrl: string;
  authToken: string;
}

export function SystemVerificationDashboard({ apiUrl, authToken }: SystemVerificationDashboardProps) {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastCheck, setLastCheck] = useState<string | null>(null);

  useEffect(() => {
    runVerification();
  }, []);

  const runVerification = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/admin/system/verify`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await response.json();
      if (data.success) {
        setHealth(data.health);
        setLastCheck(new Date().toLocaleString());
      }
    } catch (error) {
      console.error('Verification error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!health && loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-8 h-8 animate-spin text-[#C9A45C]" />
        <span className="ml-3 text-lg text-gray-600">Running system verification...</span>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="text-center py-12">
        <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
        <p className="text-gray-600 mb-4">No verification data available</p>
        <button
          onClick={runVerification}
          className="px-6 py-3 bg-[#10403B] text-white rounded-xl font-medium hover:bg-[#0d332f] transition-colors"
        >
          Run Verification
        </button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'warn': return 'text-amber-600 bg-amber-50 border-amber-200';
      case 'fail': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckCircle2 className="w-5 h-5" />;
      case 'warn': return <AlertTriangle className="w-5 h-5" />;
      case 'fail': return <XCircle className="w-5 h-5" />;
      default: return <Circle className="w-5 h-5" />;
    }
  };

  const getOverallColor = (overall: string) => {
    switch (overall) {
      case 'healthy': return 'from-emerald-500 to-green-400';
      case 'degraded': return 'from-amber-500 to-orange-400';
      case 'critical': return 'from-red-500 to-rose-400';
      default: return 'from-gray-500 to-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Status */}
      <div className={`bg-gradient-to-r ${getOverallColor(health.overall)} rounded-3xl p-8 text-white shadow-xl`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Shield className="w-10 h-10" />
              <div>
                <h2 className="text-3xl font-black">System Health: {health.overall.toUpperCase()}</h2>
                <p className="text-sm opacity-90">Overall Score: {health.score}/100</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-6 mt-6">
              <StatBox label="Passed" value={health.summary.passed} icon="✓" />
              <StatBox label="Warnings" value={health.summary.warnings} icon="⚠" />
              <StatBox label="Failed" value={health.summary.failed} icon="✕" />
            </div>
          </div>

          <div className="text-right">
            <button
              onClick={runVerification}
              disabled={loading}
              className="px-6 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl font-medium transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Re-verify
            </button>
            {lastCheck && (
              <p className="text-xs mt-2 opacity-75">Last check: {lastCheck}</p>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 w-full h-3 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-white/80 rounded-full transition-all duration-1000"
            style={{ width: `${health.score}%` }}
          />
        </div>
      </div>

      {/* Health Checks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <HealthCheckCard
          title="Database"
          icon={<Database className="w-6 h-6" />}
          check={health.checks.database}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
        
        <HealthCheckCard
          title="Backend"
          icon={<Server className="w-6 h-6" />}
          check={health.checks.backend}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
        
        <HealthCheckCard
          title="Integrations"
          icon={<Zap className="w-6 h-6" />}
          check={health.checks.integrations}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
        
        <HealthCheckCard
          title="APIs"
          icon={<Activity className="w-6 h-6" />}
          check={health.checks.apis}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
        
        <HealthCheckCard
          title="Performance"
          icon={<TrendingUp className="w-6 h-6" />}
          check={health.checks.performance}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
        
        <HealthCheckCard
          title="Security"
          icon={<Lock className="w-6 h-6" />}
          check={health.checks.security}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
      </div>

      {/* Verification Details */}
      <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">✅ Verification Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard label="Total Checks" value={health.summary.totalChecks} color="blue" />
          <SummaryCard label="Passed" value={health.summary.passed} color="green" />
          <SummaryCard label="Warnings" value={health.summary.warnings} color="amber" />
          <SummaryCard label="Failed" value={health.summary.failed} color="red" />
        </div>
      </div>
    </div>
  );
}

function StatBox({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
      <div className="text-3xl font-bold mb-1">{icon} {value}</div>
      <div className="text-sm opacity-90">{label}</div>
    </div>
  );
}

function HealthCheckCard({ title, icon, check, getStatusColor, getStatusIcon }: any) {
  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-lg overflow-hidden">
      <div className={`px-6 py-4 border-b ${getStatusColor(check.status)}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {icon}
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-xs opacity-75">{check.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {getStatusIcon(check.status)}
            <span className="text-xl font-bold">{check.score}%</span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-3">
        {check.checks.map((subCheck: any, idx: number) => (
          <div key={idx} className="flex items-start justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div className="flex items-start gap-3">
              <div className="mt-0.5">{getStatusIcon(subCheck.status)}</div>
              <div>
                <div className="font-medium text-sm text-gray-900">{subCheck.name}</div>
                <div className="text-xs text-gray-600 mt-1">{subCheck.message}</div>
                {subCheck.value !== undefined && (
                  <div className="text-xs text-gray-500 mt-1">
                    Value: {typeof subCheck.value === 'object' ? JSON.stringify(subCheck.value) : subCheck.value}
                  </div>
                )}
              </div>
            </div>
            <div className={`px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(subCheck.status)}`}>
              {subCheck.status.toUpperCase()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200'
  };

  return (
    <div className={`p-4 rounded-xl border-2 ${colors[color]}`}>
      <div className="text-3xl font-bold mb-1">{value}</div>
      <div className="text-xs font-medium">{label}</div>
    </div>
  );
}
