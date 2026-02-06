import { useState, useEffect } from 'react';
import { Clock, CheckCircle, XCircle, AlertTriangle, User, Camera } from 'lucide-react';
import { tenantFetch } from '../../utils/tenantApi';

type RoomStatus = 'dirty' | 'cleaning' | 'clean' | 'inspected' | 'occupied' | 'maintenance';

interface RoomState {
  wingId: string;
  roomNumber: number;
  status: RoomStatus;
  assignedTo?: string;
  startedAt?: string;
  completedAt?: string;
  notes?: string;
  priority?: 'low' | 'normal' | 'high';
}

const STATUS_CONFIG: Record<RoomStatus, {
  label: string;
  color: string;
  bgColor: string;
  icon: JSX.Element;
}> = {
  dirty: {
    label: 'Needs Cleaning',
    color: 'text-red-700',
    bgColor: 'bg-red-100 border-red-300',
    icon: <XCircle className="w-5 h-5" />
  },
  cleaning: {
    label: 'In Progress',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100 border-yellow-300',
    icon: <Clock className="w-5 h-5" />
  },
  clean: {
    label: 'Clean',
    color: 'text-green-700',
    bgColor: 'bg-green-100 border-green-300',
    icon: <CheckCircle className="w-5 h-5" />
  },
  inspected: {
    label: 'Inspected',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100 border-blue-300',
    icon: <CheckCircle className="w-5 h-5" />
  },
  occupied: {
    label: 'Occupied',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100 border-gray-300',
    icon: <User className="w-5 h-5" />
  },
  maintenance: {
    label: 'Maintenance',
    color: 'text-orange-700',
    bgColor: 'bg-orange-100 border-orange-300',
    icon: <AlertTriangle className="w-5 h-5" />
  }
};

const STAFF_MEMBERS = [
  { id: '1', name: 'Maria' },
  { id: '2', name: 'Tendai' },
  { id: '3', name: 'Grace' },
  { id: '4', name: 'Chipo' }
];

const WINGS = [
  { id: 'garden-view', name: 'Garden View', rooms: 5 },
  { id: 'pool-view', name: 'Pool View', rooms: 4 },
  { id: 'executive', name: 'Executive Suite', rooms: 3 },
  { id: 'presidential', name: 'Presidential Suite', rooms: 1 }
];

export function HousekeepingDashboard() {
  const [rooms, setRooms] = useState<RoomState[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState<RoomState | null>(null);

  useEffect(() => {
    loadRoomStatuses();
  }, []);

  const loadRoomStatuses = async () => {
    setLoading(true);
    try {
      const response = await tenantFetch('/villa/admin/housekeeping/rooms', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('villa-admin-token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRooms(data.rooms);
      } else {
        // Initialize with default statuses if no data
        initializeDefaultRooms();
      }
    } catch (error) {
      console.error('Error loading room statuses:', error);
      initializeDefaultRooms();
    } finally {
      setLoading(false);
    }
  };

  const initializeDefaultRooms = () => {
    const defaultRooms: RoomState[] = [];
    WINGS.forEach(wing => {
      for (let i = 1; i <= wing.rooms; i++) {
        defaultRooms.push({
          wingId: wing.id,
          roomNumber: i,
          status: 'clean',
          priority: 'normal'
        });
      }
    });
    setRooms(defaultRooms);
  };

  const updateRoomStatus = async (wingId: string, roomNumber: number, status: RoomStatus) => {
    try {
      const response = await tenantFetch('/villa/admin/housekeeping/update', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('villa-admin-token')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ wingId, roomNumber, status })
      });

      if (response.ok) {
        // Update local state
        setRooms(prev => prev.map(room => 
          room.wingId === wingId && room.roomNumber === roomNumber
            ? { ...room, status, completedAt: status === 'clean' ? new Date().toISOString() : room.completedAt }
            : room
        ));
      }
    } catch (error) {
      console.error('Error updating room status:', error);
    }
  };

  const assignStaff = async (wingId: string, roomNumber: number, staffName: string) => {
    try {
      const response = await tenantFetch('/villa/admin/housekeeping/assign', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('villa-admin-token')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ wingId, roomNumber, staffName })
      });

      if (response.ok) {
        setRooms(prev => prev.map(room => 
          room.wingId === wingId && room.roomNumber === roomNumber
            ? { ...room, assignedTo: staffName, status: 'cleaning', startedAt: new Date().toISOString() }
            : room
        ));
      }
    } catch (error) {
      console.error('Error assigning staff:', error);
    }
  };

  const getStats = () => {
    const stats = {
      dirty: rooms.filter(r => r.status === 'dirty').length,
      cleaning: rooms.filter(r => r.status === 'cleaning').length,
      clean: rooms.filter(r => r.status === 'clean').length,
      inspected: rooms.filter(r => r.status === 'inspected').length,
      maintenance: rooms.filter(r => r.status === 'maintenance').length,
      total: rooms.length
    };
    return stats;
  };

  const stats = getStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C9A45C]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard
          label="Needs Cleaning"
          value={stats.dirty}
          color="red"
          icon={<XCircle className="w-5 h-5" />}
        />
        <StatCard
          label="In Progress"
          value={stats.cleaning}
          color="yellow"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          label="Clean"
          value={stats.clean}
          color="green"
          icon={<CheckCircle className="w-5 h-5" />}
        />
        <StatCard
          label="Inspected"
          value={stats.inspected}
          color="blue"
          icon={<CheckCircle className="w-5 h-5" />}
        />
        <StatCard
          label="Maintenance"
          value={stats.maintenance}
          color="orange"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
      </div>

      {/* Room Grid by Wing */}
      <div className="space-y-6">
        {WINGS.map(wing => (
          <div key={wing.id} className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{wing.name}</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {rooms
                .filter(room => room.wingId === wing.id)
                .map(room => {
                  const config = STATUS_CONFIG[room.status];
                  return (
                    <div
                      key={`${room.wingId}-${room.roomNumber}`}
                      onClick={() => setSelectedRoom(room)}
                      className={`${config.bgColor} border-2 rounded-xl p-4 cursor-pointer hover:shadow-lg transition-all`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-lg font-bold text-gray-900">
                          Room {room.roomNumber}
                        </span>
                        <div className={config.color}>
                          {config.icon}
                        </div>
                      </div>
                      
                      <p className={`text-xs font-medium ${config.color} mb-2`}>
                        {config.label}
                      </p>
                      
                      {room.assignedTo && (
                        <div className="flex items-center gap-1 text-xs text-gray-600">
                          <User className="w-3 h-3" />
                          <span>{room.assignedTo}</span>
                        </div>
                      )}
                      
                      {room.priority === 'high' && (
                        <div className="mt-2 text-xs font-semibold text-red-600">
                          ⚡ Priority
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </div>

      {/* Room Detail Modal */}
      {selectedRoom && (
        <RoomDetailModal
          room={selectedRoom}
          onClose={() => setSelectedRoom(null)}
          onUpdateStatus={updateRoomStatus}
          onAssignStaff={assignStaff}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: number; color: string; icon: JSX.Element }) {
  const colorClasses = {
    red: 'bg-red-50 border-red-200 text-red-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700'
  };

  return (
    <div className={`${colorClasses[color]} border-2 rounded-xl p-4`}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="text-3xl font-bold">{value}</p>
    </div>
  );
}

function RoomDetailModal({ 
  room, 
  onClose, 
  onUpdateStatus,
  onAssignStaff 
}: { 
  room: RoomState; 
  onClose: () => void;
  onUpdateStatus: (wingId: string, roomNumber: number, status: RoomStatus) => void;
  onAssignStaff: (wingId: string, roomNumber: number, staffName: string) => void;
}) {
  const [notes, setNotes] = useState(room.notes || '');

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">
            Room {room.roomNumber} - {WINGS.find(w => w.id === room.wingId)?.name}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>

        {/* Status Buttons */}
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-700 mb-3">Update Status:</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(STATUS_CONFIG).map(([status, config]) => (
              <button
                key={status}
                onClick={() => onUpdateStatus(room.wingId, room.roomNumber, status as RoomStatus)}
                className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                  room.status === status
                    ? config.bgColor + ' ' + config.color
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {config.label}
              </button>
            ))}
          </div>
        </div>

        {/* Assign Staff */}
        <div className="mb-6">
          <p className="text-sm font-medium text-gray-700 mb-3">Assign to:</p>
          <div className="grid grid-cols-2 gap-2">
            {STAFF_MEMBERS.map(staff => (
              <button
                key={staff.id}
                onClick={() => onAssignStaff(room.wingId, room.roomNumber, staff.name)}
                className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                  room.assignedTo === staff.name
                    ? 'bg-[#C9A45C] border-[#C9A45C] text-white'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {staff.name}
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Notes:</p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes about this room..."
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-[#C9A45C] focus:ring-2 focus:ring-[#C9A45C]/20 transition-all resize-none"
            rows={3}
          />
        </div>

        {/* Time Info */}
        {room.startedAt && (
          <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
            <p>Started: {new Date(room.startedAt).toLocaleTimeString()}</p>
            {room.completedAt && (
              <p>Completed: {new Date(room.completedAt).toLocaleTimeString()}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
