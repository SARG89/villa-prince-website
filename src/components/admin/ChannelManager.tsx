import { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  RefreshCw, 
  Calendar, 
  ExternalLink, 
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
  Wifi,
  WifiOff,
  Link as LinkIcon,
} from 'lucide-react';
import { tenantFetchJson, tenantFetch } from '../../utils/tenantApi';
import { adminFetch, adminGet, adminPost, adminDelete } from '../../utils/adminApi';
import { getAdminAuthHeaders } from '../../utils/adminTokenManager';

interface ICalFeed {
  id: string;
  source: string;
  url: string;
  addedAt: string;
}

interface RoomFeeds {
  roomId: string;
  feeds: ICalFeed[];
  updatedAt: string | null;
}

interface SyncStatus {
  roomId: string;
  syncing: boolean;
  blocksCount?: number;
  errors?: string[];
  lastSync?: string;
}

const ALL_ROOMS = [
  { id: 'nancy-1', name: 'Nancy Wing - Room 1' },
  { id: 'nancy-2', name: 'Nancy Wing - Room 2' },
  { id: 'nancy-3', name: 'Nancy Wing - Room 3' },
  { id: 'nicole-1', name: 'Nicole Wing - Room 1' },
  { id: 'nicole-2', name: 'Nicole Wing - Room 2' },
  { id: 'nicole-3', name: 'Nicole Wing - Room 3' },
  { id: 'natalie-1', name: 'Natalie Suite' },
  { id: 'noreen-1', name: 'Noreen Wing - Premium 1' },
  { id: 'noreen-2', name: 'Noreen Wing - Premium 2' },
];

const COMMON_SOURCES = [
  { value: 'booking.com', label: 'Booking.com', color: '#003580' },
  { value: 'airbnb', label: 'Airbnb', color: '#FF5A5F' },
  { value: 'vrbo', label: 'VRBO', color: '#0066FF' },
  { value: 'expedia', label: 'Expedia', color: '#FFCB00' },
  { value: 'other', label: 'Other', color: '#6B7280' },
];

export function ChannelManager() {
  const [roomsData, setRoomsData] = useState<Record<string, RoomFeeds>>({});
  const [syncStatus, setSyncStatus] = useState<Record<string, SyncStatus>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Add feed modal state
  const [addingToRoom, setAddingToRoom] = useState<string | null>(null);
  const [newFeedSource, setNewFeedSource] = useState('booking.com');
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [addingFeed, setAddingFeed] = useState(false);
  
  // Sync all state
  const [syncingAll, setSyncingAll] = useState(false);
  const [lastSyncAll, setLastSyncAll] = useState<string | null>(null);

  useEffect(() => {
    loadAllRooms();
  }, []);

  const loadAllRooms = async () => {
    setLoading(true);
    setError('');
    
    try {
      const results: Record<string, RoomFeeds> = {};
      
      for (const room of ALL_ROOMS) {
        try {
          const data = await adminGet<{
            success: boolean;
            roomId: string;
            feeds: ICalFeed[];
            updatedAt: string | null;
          }>(`/villa/admin/ical/feeds/${room.id}`);
          
          results[room.id] = {
            roomId: room.id,
            feeds: data.feeds || [],
            updatedAt: data.updatedAt,
          };
        } catch (err) {
          console.error(`Failed to load feeds for ${room.id}:`, err);
          results[room.id] = {
            roomId: room.id,
            feeds: [],
            updatedAt: null,
          };
        }
      }
      
      setRoomsData(results);
    } catch (err: any) {
      setError(err?.message || 'Failed to load room feeds');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFeed = async () => {
    if (!addingToRoom || !newFeedUrl.trim()) return;
    
    setAddingFeed(true);
    setError('');
    
    try {
      const data = await adminPost<{ success: boolean; feed: ICalFeed }>(
        `/villa/admin/ical/feeds/${addingToRoom}`,
        {
          source: newFeedSource,
          url: newFeedUrl.trim(),
        }
      );
      
      // Update local state
      setRoomsData(prev => ({
        ...prev,
        [addingToRoom]: {
          ...prev[addingToRoom],
          feeds: [...(prev[addingToRoom]?.feeds || []), data.feed],
          updatedAt: new Date().toISOString(),
        },
      }));
      
      // Close modal
      setAddingToRoom(null);
      setNewFeedUrl('');
      setNewFeedSource('booking.com');
      
      // Auto-sync after adding
      await syncRoom(addingToRoom);
    } catch (err: any) {
      setError(err?.message || 'Failed to add feed');
    } finally {
      setAddingFeed(false);
    }
  };

  const handleRemoveFeed = async (roomId: string, feedId: string) => {
    if (!confirm('Remove this iCal feed? Synced blocks will remain until next sync.')) return;
    
    setError('');
    
    try {
      await adminDelete(`/villa/admin/ical/feeds/${roomId}/${feedId}`);
      
      // Update local state
      setRoomsData(prev => ({
        ...prev,
        [roomId]: {
          ...prev[roomId],
          feeds: prev[roomId].feeds.filter(f => f.id !== feedId),
          updatedAt: new Date().toISOString(),
        },
      }));
    } catch (err: any) {
      setError(err?.message || 'Failed to remove feed');
    }
  };

  const syncRoom = async (roomId: string) => {
    setSyncStatus(prev => ({
      ...prev,
      [roomId]: { roomId, syncing: true },
    }));
    
    setError('');
    
    try {
      const data = await adminPost<{
        success: boolean;
        roomId: string;
        blocksCount: number;
        errors: string[];
      }>(`/villa/admin/ical/sync/${roomId}`);
      
      setSyncStatus(prev => ({
        ...prev,
        [roomId]: {
          roomId,
          syncing: false,
          blocksCount: data.blocksCount,
          errors: data.errors,
          lastSync: new Date().toISOString(),
        },
      }));
      
      if (data.errors.length > 0) {
        setError(`Sync completed with errors: ${data.errors.join(', ')}`);
      }
    } catch (err: any) {
      setSyncStatus(prev => ({
        ...prev,
        [roomId]: {
          roomId,
          syncing: false,
          errors: [err?.message || 'Sync failed'],
        },
      }));
      setError(err?.message || 'Failed to sync room');
    }
  };

  const syncAll = async () => {
    setSyncingAll(true);
    setError('');
    
    try {
      const data = await adminPost<{
        success: boolean;
        totalBlocks: number;
        totalErrors: number;
        rooms: Array<{ roomId: string; blocksCount: number; errors: string[] }>;
      }>(`/villa/admin/ical/sync-all`);
      
      // Update sync status for all rooms
      const newStatus: Record<string, SyncStatus> = {};
      const now = new Date().toISOString();
      
      data.rooms.forEach(room => {
        newStatus[room.roomId] = {
          roomId: room.roomId,
          syncing: false,
          blocksCount: room.blocksCount,
          errors: room.errors,
          lastSync: now,
        };
      });
      
      setSyncStatus(newStatus);
      setLastSyncAll(now);
      
      if (data.totalErrors > 0) {
        setError(`Sync completed with ${data.totalErrors} error(s)`);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to sync all rooms');
    } finally {
      setSyncingAll(false);
    }
  };

  const getSourceColor = (source: string) => {
    const match = COMMON_SOURCES.find(s => s.value === source);
    return match?.color || '#6B7280';
  };

  const getSourceLabel = (source: string) => {
    const match = COMMON_SOURCES.find(s => s.value === source);
    return match?.label || source;
  };

  const formatTimestamp = (iso: string | null) => {
    if (!iso) return 'Never';
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return `${Math.floor(diffMins / 1440)}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header - REMOVED: Title is now in parent LuxuryCard wrapper */}
      <div className="flex items-center justify-end">
        <button
          onClick={syncAll}
          disabled={syncingAll}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {syncingAll ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Sync All Rooms
        </button>
      </div>

      {/* Global sync status */}
      {lastSyncAll && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">Last full sync: {formatTimestamp(lastSyncAll)}</span>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-2 text-red-800">
            <AlertCircle className="w-5 h-5 mt-0.5" />
            <div>
              <p className="font-medium">Error</p>
              <p className="text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Rooms grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ALL_ROOMS.map(room => {
          const data = roomsData[room.id];
          const status = syncStatus[room.id];
          const hasFeeds = data?.feeds && data.feeds.length > 0;

          return (
            <div
              key={room.id}
              className="bg-white border border-gray-200 rounded-lg p-5 hover:border-emerald-300 transition-colors"
            >
              {/* Room header */}
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-gray-900">{room.name}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {hasFeeds ? `${data.feeds.length} feed(s) connected` : 'No feeds connected'}
                  </p>
                </div>
                
                {hasFeeds && (
                  <button
                    onClick={() => syncRoom(room.id)}
                    disabled={status?.syncing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 transition-colors"
                    title="Sync this room now"
                  >
                    {status?.syncing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    Sync
                  </button>
                )}
              </div>

              {/* Sync status */}
              {status?.lastSync && (
                <div className="mb-3 flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-600">
                    Last sync: {formatTimestamp(status.lastSync)}
                  </span>
                  {status.blocksCount !== undefined && (
                    <span className="ml-auto text-emerald-600 font-medium">
                      {status.blocksCount} block{status.blocksCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              )}

              {status?.errors && status.errors.length > 0 && (
                <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                  {status.errors.map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              )}

              {/* Feeds list */}
              {hasFeeds ? (
                <div className="space-y-2 mb-3">
                  {data.feeds.map(feed => (
                    <div
                      key={feed.id}
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getSourceColor(feed.source) }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-gray-900">
                            {getSourceLabel(feed.source)}
                          </span>
                          <a
                            href={feed.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-gray-600"
                            title="View iCal URL"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <p className="text-xs text-gray-500 truncate">
                          {feed.url}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveFeed(room.id, feed.id)}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded hover:bg-red-50 transition-colors"
                        title="Remove feed"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mb-3 p-4 border-2 border-dashed border-gray-200 rounded-lg text-center">
                  <WifiOff className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No channels connected</p>
                </div>
              )}

              {/* Add feed button */}
              <button
                onClick={() => setAddingToRoom(room.id)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-emerald-600 text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add iCal Feed
              </button>
            </div>
          );
        })}
      </div>

      {/* Add Feed Modal */}
      {addingToRoom && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" style={{ zoom: 1.33333 }}>
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6" style={{ zoom: 0.55 }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Add iCal Feed</h3>
              <button
                onClick={() => setAddingToRoom(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Channel / Source
                </label>
                <select
                  value={newFeedSource}
                  onChange={(e) => setNewFeedSource(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {COMMON_SOURCES.map(source => (
                    <option key={source.value} value={source.value}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  iCal URL
                </label>
                <input
                  type="url"
                  value={newFeedUrl}
                  onChange={(e) => setNewFeedUrl(e.target.value)}
                  placeholder="https://admin.booking.com/ical/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Get this from your {getSourceLabel(newFeedSource)} extranet under Calendar → Export
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setAddingToRoom(null)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddFeed}
                  disabled={!newFeedUrl.trim() || addingFeed}
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {addingFeed ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : (
                    'Add & Sync'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-start gap-3">
          <LinkIcon className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900 mb-2">How to get iCal URLs</h4>
            <div className="space-y-2 text-sm text-blue-800">
              <p><strong>Booking.com:</strong> Extranet → Property → Calendar → Calendar export → Copy "iCal link"</p>
              <p><strong>Airbnb:</strong> Calendar → Availability settings → Export calendar → Copy link</p>
              <p><strong>VRBO:</strong> Calendar → Import/Export → Copy "Export calendar URL"</p>
            </div>
            <p className="text-xs text-blue-700 mt-3">
              After adding a feed, the system will sync automatically. You can also manually trigger syncs anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}