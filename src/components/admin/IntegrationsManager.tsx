/**
 * 🌐 INTEGRATIONS MANAGER
 * 
 * Manage all external platform integrations:
 * - iCal feeds (TripAdvisor, Expedia, VRBO, etc.)
 * - Review platforms
 * - Payment gateways
 * - Communications
 * - Analytics
 */

import React, { useState, useEffect } from 'react';
import {
  Globe,
  Calendar,
  Star,
  CreditCard,
  Mail,
  BarChart3,
  Check,
  X,
  Settings,
  Plus,
  RefreshCw,
  AlertCircle
} from 'lucide-react';

interface IntegrationsManagerProps {
  apiUrl: string;
  authToken: string;
}

export function IntegrationsManager({ apiUrl, authToken }: IntegrationsManagerProps) {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/admin/integrations`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await response.json();
      if (data.success) {
        setIntegrations(data.integrations);
      }
    } catch (error) {
      console.error('Failed to fetch integrations:', error);
    } finally {
      setLoading(false);
    }
  };

  const initializeRecommended = async () => {
    try {
      await fetch(`${apiUrl}/admin/integrations/initialize`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      fetchIntegrations();
    } catch (error) {
      console.error('Failed to initialize:', error);
    }
  };

  const categories = [
    { id: 'all', name: 'All Integrations', icon: <Globe className="w-4 h-4" />, count: integrations.length },
    { id: 'ical_sync', name: 'iCal Feeds', icon: <Calendar className="w-4 h-4" />, count: integrations.filter(i => i.category === 'ical_sync').length },
    { id: 'reviews', name: 'Reviews', icon: <Star className="w-4 h-4" />, count: integrations.filter(i => i.category === 'reviews').length },
    { id: 'payments', name: 'Payments', icon: <CreditCard className="w-4 h-4" />, count: integrations.filter(i => i.category === 'payments').length },
    { id: 'communication', name: 'Communication', icon: <Mail className="w-4 h-4" />, count: integrations.filter(i => i.category === 'communication').length },
    { id: 'analytics', name: 'Analytics', icon: <BarChart3 className="w-4 h-4" />, count: integrations.filter(i => i.category === 'analytics').length }
  ];

  const filteredIntegrations = selectedCategory === 'all' 
    ? integrations 
    : integrations.filter(i => i.category === selectedCategory);

  const enabledCount = integrations.filter(i => i.enabled).length;
  const activeCount = integrations.filter(i => i.status === 'active').length;
  const errorCount = integrations.filter(i => i.status === 'error').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#10403B] to-[#0d332f] rounded-3xl p-8 text-white">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-black mb-2">🌐 Integrations Manager</h2>
            <p className="text-emerald-200">Connect Villa Prince to external platforms</p>
          </div>
          <button
            onClick={initializeRecommended}
            className="px-6 py-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl font-medium transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Initialize Recommended
          </button>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Total" value={integrations.length} icon="🔗" />
          <StatCard label="Enabled" value={enabledCount} icon="✓" />
          <StatCard label="Active" value={activeCount} icon="⚡" />
          <StatCard label="Errors" value={errorCount} icon="⚠" />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-4 py-2 rounded-xl font-medium transition-all flex items-center gap-2 ${
              selectedCategory === cat.id
                ? 'bg-[#10403B] text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200'
            }`}
          >
            {cat.icon}
            {cat.name}
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              selectedCategory === cat.id ? 'bg-white/20' : 'bg-gray-100'
            }`}>
              {cat.count}
            </span>
          </button>
        ))}
      </div>

      {/* Integrations Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-8 h-8 animate-spin text-[#C9A45C]" />
        </div>
      ) : filteredIntegrations.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
          <Globe className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Integrations Yet</h3>
          <p className="text-gray-600 mb-4">Click "Initialize Recommended" to set up essential integrations</p>
          <button
            onClick={initializeRecommended}
            className="px-6 py-3 bg-[#10403B] text-white rounded-xl font-medium hover:bg-[#0d332f] transition-colors"
          >
            Get Started
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredIntegrations.map((integration) => (
            <IntegrationCard
              key={integration.id}
              integration={integration}
              apiUrl={apiUrl}
              authToken={authToken}
              onUpdate={fetchIntegrations}
            />
          ))}
        </div>
      )}

      {/* Recommended Platforms */}
      <RecommendedPlatforms />
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
      <div className="text-2xl font-bold mb-1">{icon} {value}</div>
      <div className="text-xs opacity-90">{label}</div>
    </div>
  );
}

function IntegrationCard({ integration, apiUrl, authToken, onUpdate }: any) {
  const [expanded, setExpanded] = useState(false);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">Active</span>;
      case 'inactive':
        return <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-bold">Inactive</span>;
      case 'error':
        return <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">Error</span>;
      default:
        return <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">Pending</span>;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'ical_sync': return '📅';
      case 'reviews': return '⭐';
      case 'payments': return '💳';
      case 'communication': return '📨';
      case 'analytics': return '📊';
      default: return '🔗';
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100 shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="text-3xl">{getCategoryIcon(integration.category)}</div>
            <div>
              <h3 className="font-bold text-gray-900">{integration.name}</h3>
              <p className="text-xs text-gray-600">{integration.category.replace('_', ' ')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {integration.enabled ? (
              <Check className="w-5 h-5 text-emerald-600" />
            ) : (
              <X className="w-5 h-5 text-gray-400" />
            )}
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-4">{integration.description}</p>

        <div className="flex items-center justify-between">
          {getStatusBadge(integration.status)}
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[#C9A45C] hover:text-[#9d7b3a] font-medium text-sm flex items-center gap-1"
          >
            <Settings className="w-4 h-4" />
            Configure
          </button>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
            <div className="text-xs text-gray-600">
              <strong>Sync Frequency:</strong> {integration.syncFrequency || 'N/A'}
            </div>
            <div className="text-xs text-gray-600">
              <strong>Total Syncs:</strong> {integration.totalSyncs || 0}
            </div>
            <div className="text-xs text-gray-600">
              <strong>Success Rate:</strong> {integration.totalSyncs > 0 
                ? Math.round((integration.successfulSyncs / integration.totalSyncs) * 100)
                : 0}%
            </div>
            {integration.lastError && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  <div className="text-xs text-red-700">{integration.lastError}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RecommendedPlatforms() {
  const recommended = [
    {
      name: 'TripAdvisor',
      category: 'iCal + Reviews',
      description: 'Sync bookings and import reviews from the world\'s largest travel platform',
      priority: 'High',
      benefits: ['Avoid double bookings', 'Manage reviews', 'Increase visibility']
    },
    {
      name: 'Expedia',
      category: 'iCal Sync',
      description: 'Connect to Expedia family (Hotels.com, Vrbo, etc.)',
      priority: 'High',
      benefits: ['Global distribution', 'Auto calendar sync', 'Rate management']
    },
    {
      name: 'WhatsApp Business',
      category: 'Communication',
      description: 'Send booking confirmations via WhatsApp - perfect for Zimbabwe market',
      priority: 'High',
      benefits: ['Instant notifications', 'High open rates', 'Guest chat']
    },
    {
      name: 'Stripe',
      category: 'Payments',
      description: 'Accept international credit cards',
      priority: 'Medium',
      benefits: ['Global payments', 'Multi-currency', 'Secure checkout']
    }
  ];

  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">⭐ Recommended for Villa Prince</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommended.map((platform, idx) => (
          <div key={idx} className="p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="font-bold text-gray-900">{platform.name}</h4>
                <p className="text-xs text-gray-600">{platform.category}</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                platform.priority === 'High' 
                  ? 'bg-red-100 text-red-700' 
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {platform.priority}
              </span>
            </div>
            <p className="text-sm text-gray-700 mb-3">{platform.description}</p>
            <div className="space-y-1">
              {platform.benefits.map((benefit, bIdx) => (
                <div key={bIdx} className="flex items-center gap-2 text-xs text-emerald-700">
                  <Check className="w-3 h-3" />
                  {benefit}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
