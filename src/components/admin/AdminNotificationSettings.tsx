/**
 * BIT 2: ADMIN NOTIFICATION SETTINGS
 * 
 * Control panel for multi-channel notification system:
 * - Toggle channels on/off
 * - Send test notifications
 * - View cost analytics
 * - Manage notification history
 */

import React, { useState, useEffect } from 'react';
import { Bell, Mail, MessageSquare, Phone, Send, DollarSign, History, Settings, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { tenantFetchJson } from '../../utils/tenantApi';
import { adminTokenManager } from '../../utils/adminAuth';

type NotificationChannel = 'email' | 'sms' | 'whatsapp';

interface NotificationSettings {
  tenantId: string;
  enabledChannels: NotificationChannel[];
  whatsappEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
  africastalkingApiKey?: string;
  africastalkingUsername?: string;
  resendApiKey?: string;
  fromEmail?: string;
  fromName?: string;
  senderIdSMS?: string;
  costTracking: {
    sms: number;
    whatsapp: number;
  };
}

interface NotificationCosts {
  month: string;
  totalCost: number;
  breakdown: Record<NotificationChannel, number>;
}

export function AdminNotificationSettings() {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [costs, setCosts] = useState<NotificationCosts | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'settings' | 'test' | 'analytics'>('settings');

  // Test notification state
  const [testChannel, setTestChannel] = useState<NotificationChannel>('email');
  const [testEmail, setTestEmail] = useState('');
  const [testPhone, setTestPhone] = useState('');
  const [testSending, setTestSending] = useState(false);

  useEffect(() => {
    loadSettings();
    loadCosts();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const token = adminTokenManager.getToken();
      const data = await tenantFetchJson<NotificationSettings>(
        '/villa/notifications/settings',
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      setSettings(data);
    } catch (error) {
      console.error('Failed to load notification settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCosts = async () => {
    try {
      const token = adminTokenManager.getToken();
      const data = await tenantFetchJson<NotificationCosts>(
        '/villa/notifications/costs',
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      setCosts(data);
    } catch (error) {
      console.error('Failed to load notification costs:', error);
    }
  };

  const toggleChannel = async (channel: NotificationChannel) => {
    if (!settings) return;

    try {
      setSaving(true);
      const enabledChannels = settings.enabledChannels.includes(channel)
        ? settings.enabledChannels.filter(c => c !== channel)
        : [...settings.enabledChannels, channel];

      const token = adminTokenManager.getToken();
      const response = await tenantFetchJson<{ success: boolean; settings: NotificationSettings }>(
        '/villa/notifications/settings',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            enabledChannels,
            [`${channel}Enabled`]: enabledChannels.includes(channel)
          })
        }
      );

      if (response.success) {
        setSettings(response.settings);
      }
    } catch (error) {
      console.error('Failed to toggle channel:', error);
      alert('Failed to update settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const sendTestNotification = async () => {
    if (!testEmail && !testPhone) {
      alert('Please enter an email or phone number');
      return;
    }

    try {
      setTestSending(true);
      setTestResult(null);

      const token = adminTokenManager.getToken();
      const result = await tenantFetchJson(
        '/villa/notifications/test',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            channel: testChannel,
            recipient: {
              email: testEmail || undefined,
              phone: testPhone || undefined,
              name: 'Test User'
            }
          })
        }
      );

      setTestResult(result);
    } catch (error: any) {
      console.error('Failed to send test notification:', error);
      setTestResult({ success: false, error: error.message });
    } finally {
      setTestSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <Bell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">Failed to load notification settings</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#10403B] mb-2">Notification Settings</h1>
        <p className="text-gray-600">Manage multi-channel notifications for your guests</p>
      </div>

      {/* Info Banner - Africa's Talking Setup */}
      <div className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6">
        <div className="flex gap-4">
          <div className="flex-shrink-0">
            <Bell className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="font-semibold text-blue-900 mb-2">🇿🇼 Setting Up SMS & WhatsApp for Zimbabwe</h3>
            <p className="text-sm text-blue-800 mb-3">
              Villa Prince uses <strong>Africa's Talking</strong> for SMS and WhatsApp delivery, optimized for Zimbabwean carriers (Econet, NetOne, Telecel).
            </p>
            <ol className="text-sm text-blue-800 space-y-2 ml-4 list-decimal">
              <li>
                <strong>Sign up:</strong> Visit{' '}
                <a 
                  href="https://africastalking.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="underline hover:text-blue-600"
                >
                  africastalking.com
                </a>
                {' '}and create a free account (includes $0.50 credit)
              </li>
              <li><strong>Get API credentials:</strong> Go to Settings → API Keys → Create new key</li>
              <li><strong>Add credentials:</strong> Enter your API Key and Username in the Supabase environment variables (already configured for this project)</li>
              <li><strong>Test:</strong> Use the "Test" tab above to send a sample notification</li>
            </ol>
            <p className="text-xs text-blue-700 mt-3">
              💡 <strong>Cost:</strong> ~$0.01/SMS, ~$0.02/WhatsApp. Email via Resend is free.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'settings'
              ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Settings className="w-4 h-4 inline mr-2" />
          Settings
        </button>
        <button
          onClick={() => setActiveTab('test')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'test'
              ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Send className="w-4 h-4 inline mr-2" />
          Test
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'analytics'
              ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <DollarSign className="w-4 h-4 inline mr-2" />
          Analytics
        </button>
      </div>

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          {/* Channel Toggles */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-[#10403B] mb-4">Active Channels</h2>
            <p className="text-gray-600 text-sm mb-6">
              Enable or disable notification channels. Critical notifications will always use all available channels.
            </p>

            <div className="space-y-4">
              {/* Email */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Mail className="w-6 h-6 text-[#10403B]" />
                  <div>
                    <h3 className="font-medium text-[#10403B]">Email</h3>
                    <p className="text-sm text-gray-500">Professional receipts & confirmations</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleChannel('email')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.enabledChannels.includes('email')
                      ? 'bg-[#D4AF37]'
                      : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.enabledChannels.includes('email')
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* WhatsApp */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-6 h-6 text-[#25D366]" />
                  <div>
                    <h3 className="font-medium text-[#10403B]">WhatsApp</h3>
                    <p className="text-sm text-gray-500">Instant messages & chat (Zimbabwe preferred)</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleChannel('whatsapp')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.enabledChannels.includes('whatsapp')
                      ? 'bg-[#25D366]'
                      : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.enabledChannels.includes('whatsapp')
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* SMS */}
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Phone className="w-6 h-6 text-[#10403B]" />
                  <div>
                    <h3 className="font-medium text-[#10403B]">SMS</h3>
                    <p className="text-sm text-gray-500">Critical alerts & OTP codes</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleChannel('sms')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings.enabledChannels.includes('sms')
                      ? 'bg-[#D4AF37]'
                      : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings.enabledChannels.includes('sms')
                        ? 'translate-x-6'
                        : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Cost Tracking */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-[#10403B] mb-4">Cost per Message</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">SMS</p>
                <p className="text-2xl font-bold text-[#10403B]">${settings.costTracking.sms.toFixed(4)}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600">WhatsApp</p>
                <p className="text-2xl font-bold text-[#10403B]">${settings.costTracking.whatsapp.toFixed(4)}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Test Tab */}
      {activeTab === 'test' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-[#10403B] mb-4">Send Test Notification</h2>
            <p className="text-gray-600 text-sm mb-6">
              Test your notification channels to ensure everything is working correctly.
            </p>

            <div className="space-y-4">
              {/* Channel Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Channel
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setTestChannel('email')}
                    className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                      testChannel === 'email'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Mail className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-sm font-medium">Email</p>
                  </button>
                  <button
                    onClick={() => setTestChannel('whatsapp')}
                    className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                      testChannel === 'whatsapp'
                        ? 'border-[#25D366] bg-[#25D366]/10'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <MessageSquare className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-sm font-medium">WhatsApp</p>
                  </button>
                  <button
                    onClick={() => setTestChannel('sms')}
                    className={`flex-1 p-3 rounded-lg border-2 transition-all ${
                      testChannel === 'sms'
                        ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Phone className="w-5 h-5 mx-auto mb-1" />
                    <p className="text-sm font-medium">SMS</p>
                  </button>
                </div>
              </div>

              {/* Recipient Info */}
              {testChannel === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="test@example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                  />
                </div>
              )}

              {(testChannel === 'sms' || testChannel === 'whatsapp') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+263771234567"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#D4AF37] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use E.164 format: +263 for Zimbabwe
                  </p>
                </div>
              )}

              {/* Send Button */}
              <button
                onClick={sendTestNotification}
                disabled={testSending}
                className="w-full px-6 py-3 bg-[#D4AF37] text-white rounded-lg font-medium hover:bg-[#C5A028] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {testSending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    Send Test Notification
                  </>
                )}
              </button>

              {/* Test Result */}
              {testResult && (
                <div className={`p-4 rounded-lg ${
                  testResult.success
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-start gap-3">
                    {testResult.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className={`font-medium ${
                        testResult.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {testResult.success ? 'Test notification sent!' : 'Failed to send'}
                      </p>
                      {testResult.channelResults && (
                        <div className="mt-2 text-sm space-y-1">
                          {testResult.channelResults.map((result: any, idx: number) => (
                            <p key={idx} className={result.success ? 'text-green-700' : 'text-red-700'}>
                              {result.channel}: {result.success ? `✓ Sent (${result.messageId})` : `✗ ${result.error}`}
                            </p>
                          ))}
                        </div>
                      )}
                      {testResult.error && (
                        <p className="text-sm text-red-700 mt-1">{testResult.error}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-[#10403B] mb-4">Cost Analytics</h2>
            <p className="text-gray-600 text-sm mb-6">
              Track your notification spending for {costs?.month || 'current month'}
            </p>

            {costs && (
              <>
                {/* Total Cost */}
                <div className="mb-6 p-6 bg-gradient-to-r from-[#10403B] to-[#1a5850] rounded-lg text-white">
                  <p className="text-sm opacity-90 mb-1">Total Spent This Month</p>
                  <p className="text-4xl font-bold">${costs.totalCost.toFixed(2)}</p>
                </div>

                {/* Breakdown */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg text-center">
                    <Mail className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="text-2xl font-bold text-[#10403B]">
                      ${costs.breakdown.email.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg text-center">
                    <MessageSquare className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">WhatsApp</p>
                    <p className="text-2xl font-bold text-[#10403B]">
                      ${costs.breakdown.whatsapp.toFixed(2)}
                    </p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg text-center">
                    <Phone className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">SMS</p>
                    <p className="text-2xl font-bold text-[#10403B]">
                      ${costs.breakdown.sms.toFixed(2)}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Info Card */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <Bell className="w-5 h-5 text-blue-600 flex-shrink-0" />
              <div>
                <p className="font-medium text-blue-900">Cost Optimization Tips</p>
                <ul className="text-sm text-blue-800 mt-2 space-y-1">
                  <li>• WhatsApp is most cost-effective for Zimbabwe market</li>
                  <li>• Use SMS only for critical notifications</li>
                  <li>• Email is free and works great for receipts</li>
                  <li>• Set up abandoned booking recovery to increase ROI</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}