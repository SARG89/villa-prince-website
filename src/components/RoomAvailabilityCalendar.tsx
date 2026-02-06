import { useState, useEffect } from 'react';
import { Calendar, Check, X, Minus } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { getRoomBySlug } from '../utils/roomsData';

interface Props {
  roomId: string;
  roomName: string;
}

interface RoomAvailability {
  [roomNumber: string]: boolean; // true = blocked
}

export function RoomAvailabilityCalendar({ roomId, roomName }: Props) {
  const [availability, setAvailability] = useState<{ [date: string]: RoomAvailability }>({});
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const wingData = getRoomBySlug(`${roomId}-wing`);
  const totalRooms = wingData?.individualRooms || 1;

  useEffect(() => {
    loadAvailability();
  }, [roomId]);

  const loadAvailability = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/availability/${roomId}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );
      const data = await response.json();
      
      // Convert array to structured object
      const structured: { [date: string]: RoomAvailability } = {};
      if (data.availability) {
        data.availability.forEach((item: any) => {
          const dateKey = item.key.split(':')[3];
          const roomNumber = item.key.split(':')[4];
          if (!structured[dateKey]) {
            structured[dateKey] = {};
          }
          structured[dateKey][roomNumber] = item.blocked;
        });
      }
      
      setAvailability(structured);
    } catch (err) {
      console.error('Error loading availability:', err);
    } finally {
      setLoading(false);
    }
  };

  const getAvailableRoomsForDate = (date: string): number => {
    const dateAvailability = availability[date] || {};
    const blockedCount = Object.values(dateAvailability).filter(blocked => blocked).length;
    return totalRooms - blockedCount;
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth);
    const days = [];
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateString = date.toISOString().split('T')[0];
      const availableRooms = getAvailableRoomsForDate(dateString);
      const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));
      
      const isFullyBooked = availableRooms === 0;
      const isPartiallyAvailable = availableRooms > 0 && availableRooms < totalRooms;
      const isFullyAvailable = availableRooms === totalRooms;

      days.push(
        <div
          key={day}
          className={`
            aspect-square rounded-md font-medium text-sm
            flex flex-col items-center justify-center p-1
            ${isPast 
              ? 'bg-gray-50 text-gray-300' 
              : isFullyBooked
              ? 'bg-red-50 text-red-600 border border-red-200'
              : isPartiallyAvailable
              ? 'bg-amber-50 text-amber-700 border border-amber-200'
              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }
          `}
        >
          <span className="font-semibold">{day}</span>
          {!isPast && (
            <div className="text-xs mt-0.5 flex items-center gap-1">
              {isFullyBooked ? (
                <X className="w-3 h-3" />
              ) : isPartiallyAvailable ? (
                <Minus className="w-3 h-3" />
              ) : (
                <Check className="w-3 h-3" />
              )}
              <span>{availableRooms}/{totalRooms}</span>
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-8 text-center">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mx-auto mb-4"></div>
          <div className="h-64 bg-gray-100 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-emerald-600" />
          Room Availability
        </h3>
        <div className="flex items-center gap-3">
          <button
            onClick={previousMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Previous month"
          >
            ←
          </button>
          <span className="font-medium text-gray-900 min-w-[140px] text-center">
            {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={nextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Next month"
          >
            →
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-900">
          <span className="font-semibold">{roomName}</span> has <span className="font-bold">{totalRooms}</span> individual room{totalRooms > 1 ? 's' : ''} available for booking.
          Numbers show available/total rooms for each date.
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-emerald-50 border border-emerald-200 rounded"></div>
          <span className="text-gray-700">All Rooms Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-amber-50 border border-amber-200 rounded"></div>
          <span className="text-gray-700">Partially Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-50 border border-red-200 rounded"></div>
          <span className="text-gray-700">Fully Booked</span>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-2 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="text-center text-xs font-semibold text-gray-600 py-2">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-2">
        {renderCalendar()}
      </div>

      <p className="text-sm text-gray-500 mt-6 text-center">
        Each date shows how many rooms are still available. Book via WhatsApp for the best rates!
      </p>
    </div>
  );
}
