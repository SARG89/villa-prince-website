/**
 * 🔄 BACKGROUND JOB VISIBILITY DASHBOARD
 * 
 * Track and monitor all async operations:
 * - Failed notifications
 * - Retry queue
 * - Scheduled jobs
 * - Cron status
 * - Email queue
 * - SMS queue
 */

import * as React from 'react';
import { useState, useEffect } from 'react';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  AlertTriangle,
  Mail,
  MessageSquare,
  Calendar,
  Play,
  Pause,
  Trash2
} from 'lucide-react';

interface BackgroundJob {
  id: string;
  type: 'email' | 'sms' | 'whatsapp' | 'notification' | 'cron' | 'sync';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'retrying';
  attempts: number;
  maxAttempts: number;
  payload: any;
  error?: string;
  createdAt: string;
  processedAt?: string;
  nextRetryAt?: string;
}

interface CronJob {
  name: string;
  schedule: string;
  lastRun?: string;
  lastStatus?: 'success' | 'failed';
  nextRun: string;
  enabled: boolean;
}

interface BackgroundJobsProps {
  apiUrl: string;
  authToken: string;
}

export function BackgroundJobsDashboard({ apiUrl, authToken }: BackgroundJobsProps) {
  const [jobs, setJobs] = useState<BackgroundJob[]>([]);
  const [cronJobs, setCronJobs] = useState<CronJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'failed' | 'pending' | 'processing'>('all');

  useEffect(() => {
    fetchJobs();
    fetchCronJobs();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchJobs();
      fetchCronJobs();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/background-jobs`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (response.ok) {
        const data = await response.json();
        setJobs(data.jobs || []);
      }
    } catch (error) {
      console.error('Failed to fetch background jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCronJobs = async () => {
    try {
      const response = await fetch(`${apiUrl}/admin/cron-jobs`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (response.ok) {
        const data = await response.json();
        setCronJobs(data.jobs || []);
      }
    } catch (error) {
      console.error('Failed to fetch cron jobs:', error);
    }
  };

  const retryJob = async (jobId: string) => {
    try {
      const response = await fetch(`${apiUrl}/admin/background-jobs/${jobId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (response.ok) {
        fetchJobs();
      }
    } catch (error) {
      console.error('Failed to retry job:', error);
    }
  };

  const deleteJob = async (jobId: string) => {
    try {
      const response = await fetch(`${apiUrl}/admin/background-jobs/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (response.ok) {
        fetchJobs();
      }
    } catch (error) {
      console.error('Failed to delete job:', error);
    }
  };

  const filteredJobs = jobs.filter(job => {
    if (filter === 'all') return true;
    return job.status === filter;
  });

  const stats = {
    total: jobs.length,
    pending: jobs.filter(j => j.status === 'pending').length,
    processing: jobs.filter(j => j.status === 'processing').length,
    failed: jobs.filter(j => j.status === 'failed').length,
    retrying: jobs.filter(j => j.status === 'retrying').length,
  };

  if (loading) {
    return <div className="p-8 text-center">Loading background jobs...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <StatCard label="Total Jobs" value={stats.total} color="blue" />
        <StatCard label="Pending" value={stats.pending} color="gray" />
        <StatCard label="Processing" value={stats.processing} color="yellow" />
        <StatCard label="Failed" value={stats.failed} color="red" />
        <StatCard label="Retrying" value={stats.retrying} color="orange" />
      </div>

      {/* Cron Jobs */}
      <div className="bg-white rounded-xl border-2 border-gray-100 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Calendar className="w-6 h-6 text-purple-600" />
          <h3 className="text-xl font-bold text-gray-900">Scheduled Jobs (Cron)</h3>
        </div>

        <div className="space-y-3">
          {cronJobs.map((cron, idx) => (
            <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-4">
                <div className={`w-3 h-3 rounded-full ${cron.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
                <div>
                  <div className="font-semibold text-gray-900">{cron.name}</div>
                  <div className="text-sm text-gray-600">
                    Schedule: <code className="bg-white px-2 py-1 rounded">{cron.schedule}</code>
                  </div>
                </div>
              </div>

              <div className="text-right text-sm">
                {cron.lastRun && (
                  <div className="flex items-center gap-2 text-gray-600">
                    {cron.lastStatus === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                    Last: {new Date(cron.lastRun).toLocaleString()}
                  </div>
                )}
                <div className="text-gray-500 mt-1">
                  Next: {new Date(cron.nextRun).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Job Queue */}
      <div className="bg-white rounded-xl border-2 border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-900">Job Queue</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === 'all' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === 'pending' ? 'bg-gray-500 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Pending ({stats.pending})
            </button>
            <button
              onClick={() => setFilter('processing')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === 'processing' ? 'bg-yellow-500 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Processing ({stats.processing})
            </button>
            <button
              onClick={() => setFilter('failed')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === 'failed' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              Failed ({stats.failed})
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {filteredJobs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No {filter !== 'all' ? filter : ''} jobs found
            </div>
          ) : (
            filteredJobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                onRetry={retryJob}
                onDelete={deleteJob}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    gray: 'bg-gray-50 border-gray-200 text-gray-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
  };

  return (
    <div className={`rounded-xl border-2 p-4 ${colors[color]}`}>
      <div className="text-3xl font-bold mb-1">{value}</div>
      <div className="text-sm font-medium opacity-75">{label}</div>
    </div>
  );
}

function JobRow({ job, onRetry, onDelete }: {
  job: BackgroundJob;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const getJobIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="w-5 h-5" />;
      case 'sms': case 'whatsapp': return <MessageSquare className="w-5 h-5" />;
      default: return <Clock className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-50 text-green-700 border-green-200';
      case 'failed': return 'bg-red-50 text-red-700 border-red-200';
      case 'processing': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'retrying': return 'bg-orange-50 text-orange-700 border-orange-200';
      default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
      <div className="flex items-center gap-4 flex-1">
        <div className="text-gray-600">
          {getJobIcon(job.type)}
        </div>

        <div className="flex-1">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-gray-900 capitalize">{job.type}</span>
            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(job.status)}`}>
              {job.status}
            </span>
            <span className="text-xs text-gray-500">
              Attempt {job.attempts}/{job.maxAttempts}
            </span>
          </div>

          <div className="text-sm text-gray-600 mt-1">
            Created: {new Date(job.createdAt).toLocaleString()}
            {job.error && (
              <span className="text-red-600 ml-3">
                Error: {job.error}
              </span>
            )}
          </div>

          {job.nextRetryAt && (
            <div className="text-xs text-orange-600 mt-1">
              Next retry: {new Date(job.nextRetryAt).toLocaleString()}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        {job.status === 'failed' && (
          <button
            onClick={() => onRetry(job.id)}
            className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition-colors"
            title="Retry"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        {['failed', 'completed'].includes(job.status) && (
          <button
            onClick={() => onDelete(job.id)}
            className="p-2 hover:bg-red-100 rounded-lg text-red-600 transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
