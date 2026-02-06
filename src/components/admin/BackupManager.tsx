/**
 * E2.1: BACKUP & RESTORE MANAGEMENT UI
 * 
 * Comprehensive disaster recovery interface with:
 * - One-click backup creation
 * - Backup history viewer
 * - Point-in-time restore
 * - Download backups
 * - Scheduled backup configuration
 * - Storage cleanup
 */

import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  Trash2, 
  Clock, 
  HardDrive,
  CheckCircle,
  AlertCircle,
  Settings,
  Calendar,
  Archive
} from 'lucide-react';

interface BackupMetadata {
  id: string;
  tenantId: string;
  timestamp: string;
  triggerType: 'manual' | 'scheduled' | 'auto';
  triggeredBy?: string;
  size: number;
  recordCount: number;
  dataKeys: string[];
  status: 'in_progress' | 'completed' | 'failed';
  error?: string;
  completedAt?: string;
  duration?: number;
  compressed: boolean;
}

interface BackupStats {
  totalBackups: number;
  totalSize: number;
  oldestBackup?: string;
  newestBackup?: string;
  completedBackups: number;
  failedBackups: number;
}

interface BackupSchedule {
  id: string;
  tenantId: string;
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
  retentionDays: number;
  lastRun?: string;
  nextRun?: string;
}

interface BackupManagerProps {
  apiUrl: string;
  authToken: string;
}

export function BackupManager({ apiUrl, authToken }: BackupManagerProps) {
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [stats, setStats] = useState<BackupStats | null>(null);
  const [schedule, setSchedule] = useState<BackupSchedule | null>(null);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [selectedBackup, setSelectedBackup] = useState<BackupMetadata | null>(null);

  useEffect(() => {
    fetchBackups();
    fetchStats();
    fetchSchedule();
  }, []);

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/admin/backup/list`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch backups');

      const data = await response.json();
      setBackups(data.backups || []);
    } catch (error) {
      console.error('Error fetching backups:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/backup/stats`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch stats');

      const data = await response.json();
      setStats(data.stats);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchSchedule = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/backup/schedule`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch schedule');

      const data = await response.json();
      setSchedule(data.schedule);
    } catch (error) {
      console.error('Error fetching schedule:', error);
    }
  };

  const createBackup = async () => {
    if (!confirm('Create a new backup? This may take a few moments.')) return;

    setCreating(true);
    try {
      const response = await fetch(`${apiUrl}/admin/backup/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create backup');
      }

      await fetchBackups();
      await fetchStats();
      alert('Backup created successfully!');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setCreating(false);
    }
  };

  const downloadBackup = async (backupId: string) => {
    try {
      const response = await fetch(`${apiUrl}/admin/backup/download/${backupId}`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `villa-prince-backup-${backupId}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      alert(error.message);
    }
  };

  const deleteBackup = async (backupId: string) => {
    if (!confirm('Are you sure you want to delete this backup? This action cannot be undone.')) return;

    try {
      const response = await fetch(`${apiUrl}/admin/backup/delete/${backupId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      if (!response.ok) throw new Error('Delete failed');

      await fetchBackups();
      await fetchStats();
      alert('Backup deleted successfully!');
    } catch (error: any) {
      alert(error.message);
    }
  };

  const restoreBackup = async (backupId: string, overwrite: boolean) => {
    if (!confirm(`⚠️ WARNING: This will restore data from the backup${overwrite ? ' and OVERWRITE existing data' : ''}. Continue?`)) return;

    try {
      const response = await fetch(`${apiUrl}/admin/backup/restore/${backupId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ overwrite, dryRun: false })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Restore failed');
      }

      const data = await response.json();
      alert(`Restore completed!\n\nRecords restored: ${data.result.recordsRestored}\nRecords failed: ${data.result.recordsFailed}\nDuration: ${(data.result.duration / 1000).toFixed(2)}s`);
      setShowRestoreModal(false);
    } catch (error: any) {
      alert(error.message);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDuration = (ms?: number): string => {
    if (!ms) return 'N/A';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      completed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      in_progress: 'bg-blue-100 text-blue-700 border-blue-200',
      failed: 'bg-red-100 text-red-700 border-red-200'
    };

    const icons = {
      completed: <CheckCircle className="w-3 h-3" />,
      in_progress: <Clock className="w-3 h-3" />,
      failed: <AlertCircle className="w-3 h-3" />
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${styles[status as keyof typeof styles] || styles.failed}`}>
        {icons[status as keyof typeof icons]}
        {status.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-gray-600">Total Backups</div>
            <Database className="w-5 h-5 text-[#10403B]" />
          </div>
          <div className="text-2xl font-bold text-[#10403B]">{stats?.totalBackups || 0}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-gray-600">Total Size</div>
            <HardDrive className="w-5 h-5 text-[#10403B]" />
          </div>
          <div className="text-2xl font-bold text-[#10403B]">{formatBytes(stats?.totalSize || 0)}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-gray-600">Completed</div>
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats?.completedBackups || 0}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium text-gray-600">Failed</div>
            <AlertCircle className="w-5 h-5 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-red-600">{stats?.failedBackups || 0}</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-[#10403B]">Backup History</h3>
          <p className="text-sm text-gray-500 mt-1">
            {stats?.newestBackup && `Latest: ${new Date(stats.newestBackup).toLocaleString()}`}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowScheduleModal(true)}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg flex items-center gap-2 hover:bg-gray-50 transition-colors"
          >
            <Calendar className="w-4 h-4" />
            Schedule
          </button>
          <button
            onClick={createBackup}
            disabled={creating}
            className="px-4 py-2 bg-[#10403B] text-white rounded-lg flex items-center gap-2 hover:bg-[#0d332f] transition-colors disabled:opacity-50"
          >
            <Database className="w-4 h-4" />
            {creating ? 'Creating...' : 'Create Backup'}
          </button>
        </div>
      </div>

      {/* Schedule Info */}
      {schedule && schedule.enabled && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <span className="font-semibold text-blue-900">Scheduled Backups Active</span>
          </div>
          <p className="text-sm text-blue-700">
            Frequency: {schedule.frequency.charAt(0).toUpperCase() + schedule.frequency.slice(1)} • 
            Retention: {schedule.retentionDays} days
          </p>
        </div>
      )}

      {/* Backup List */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Timestamp</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Records</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Size</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Duration</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-500">
                    Loading backups...
                  </td>
                </tr>
              ) : backups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-500">
                    No backups found. Create your first backup!
                  </td>
                </tr>
              ) : (
                backups.map((backup) => (
                  <tr key={backup.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-gray-900">
                        {new Date(backup.timestamp).toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-500">{backup.id}</div>
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(backup.status)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm text-gray-700 capitalize">{backup.triggerType}</span>
                    </td>
                    <td className="text-right py-3 px-4 text-sm text-gray-900">
                      {backup.recordCount.toLocaleString()}
                    </td>
                    <td className="text-right py-3 px-4 text-sm text-gray-900">
                      {formatBytes(backup.size)}
                    </td>
                    <td className="text-right py-3 px-4 text-sm text-gray-500">
                      {formatDuration(backup.duration)}
                    </td>
                    <td className="text-right py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        {backup.status === 'completed' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedBackup(backup);
                                setShowRestoreModal(true);
                              }}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Restore"
                            >
                              <Upload className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => downloadBackup(backup.id)}
                              className="p-2 text-[#10403B] hover:bg-gray-100 rounded-lg transition-colors"
                              title="Download"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => deleteBackup(backup.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restore Modal */}
      {showRestoreModal && selectedBackup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Upload className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#10403B]">Restore Backup</h3>
                <p className="text-sm text-gray-500">
                  {new Date(selectedBackup.timestamp).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="text-sm text-amber-800">
                  <div className="font-semibold mb-1">⚠️ Warning: Critical Operation</div>
                  <div>Restoring a backup will modify your database. Make sure you understand the implications before proceeding.</div>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Records:</span>
                <span className="font-medium text-gray-900">{selectedBackup.recordCount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Size:</span>
                <span className="font-medium text-gray-900">{formatBytes(selectedBackup.size)}</span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowRestoreModal(false)}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => restoreBackup(selectedBackup.id, false)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Restore (Keep Existing)
              </button>
              <button
                onClick={() => restoreBackup(selectedBackup.id, true)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Restore (Overwrite)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <ScheduleModal
          apiUrl={apiUrl}
          authToken={authToken}
          currentSchedule={schedule}
          onClose={() => {
            setShowScheduleModal(false);
            fetchSchedule();
          }}
        />
      )}
    </div>
  );
}

// Schedule Configuration Modal
function ScheduleModal({ 
  apiUrl, 
  authToken, 
  currentSchedule, 
  onClose 
}: { 
  apiUrl: string; 
  authToken: string; 
  currentSchedule: BackupSchedule | null; 
  onClose: () => void;
}) {
  const [formData, setFormData] = useState({
    enabled: currentSchedule?.enabled || false,
    frequency: currentSchedule?.frequency || 'daily' as 'daily' | 'weekly' | 'monthly',
    time: currentSchedule?.time || '02:00',
    retentionDays: currentSchedule?.retentionDays || 30
  });

  const saveSchedule = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/backup/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) throw new Error('Failed to save schedule');

      alert('Schedule saved successfully!');
      onClose();
    } catch (error: any) {
      alert(error.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-xl font-bold text-[#10403B] mb-4">Backup Schedule</h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">Enable Scheduled Backups</label>
            <input
              type="checkbox"
              checked={formData.enabled}
              onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
              className="w-5 h-5 text-[#10403B] rounded"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
            <select
              value={formData.frequency}
              onChange={(e) => setFormData({ ...formData, frequency: e.target.value as any })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Time (24h format)</label>
            <input
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Retention (days)</label>
            <input
              type="number"
              min="1"
              value={formData.retentionDays}
              onChange={(e) => setFormData({ ...formData, retentionDays: parseInt(e.target.value) })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <p className="text-xs text-gray-500 mt-1">Backups older than this will be automatically deleted</p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={saveSchedule}
            className="flex-1 px-4 py-2 bg-[#10403B] text-white rounded-lg hover:bg-[#0d332f] transition-colors"
          >
            Save Schedule
          </button>
        </div>
      </div>
    </div>
  );
}
