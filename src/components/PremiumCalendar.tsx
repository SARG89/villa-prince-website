import { useState } from 'react';
// Removed motion to fix CSP issue
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface PremiumCalendarProps {
  wingId: string;
  roomNumber: number;
  selectedCheckIn?: Date | null;
  selectedCheckOut?: Date | null;
  onDateSelect: (checkIn: Date, checkOut: Date) => void;
  minStay?: number;
}

interface BookedDate {
  date: string;
  status: 'booked' | 'available';
}

export function PremiumCalendar({ 
  wingId, 
  roomNumber, 
  selectedCheckIn, 
  selectedCheckOut, 
  onDateSelect,
  minStay = 1
}: PremiumCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [bookedDates, setBookedDates] = useState<BookedDate[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectingCheckIn, setSelectingCheckIn] = useState(true);
  const [tempCheckIn, setTempCheckIn] = useState<Date | null>(selectedCheckIn || null);
  const [tempCheckOut, setTempCheckOut] = useState<Date | null>(selectedCheckOut || null);

  // Fetch booked dates for the room
  useEffect(() => {
    fetchBookedDates();
  }, [wingId, roomNumber, currentMonth]);

  const fetchBookedDates = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/availability/room/${wingId}/${roomNumber}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setBookedDates(data.dates || []);
      }
    } catch (error) {
      console.error('Error fetching booked dates:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek, year, month };
  };

  const isDateBooked = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return bookedDates.some(d => d.date === dateStr && d.status === 'booked');
  };

  const isDateInPast = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isDateInRange = (date: Date) => {
    if (!tempCheckIn || !tempCheckOut) return false;
    return date >= tempCheckIn && date <= tempCheckOut;
  };

  const isDateSelected = (date: Date) => {
    if (!tempCheckIn) return false;
    if (!tempCheckOut && tempCheckIn.getTime() === date.getTime()) return true;
    return date.getTime() === tempCheckIn.getTime() || date.getTime() === tempCheckOut.getTime();
  };

  const handleDateClick = (date: Date) => {
    if (isDateBooked(date) || isDateInPast(date)) return;

    if (selectingCheckIn || !tempCheckIn) {
      // Selecting check-in
      setTempCheckIn(date);
      setTempCheckOut(null);
      setSelectingCheckIn(false);
    } else {
      // Selecting check-out
      if (date <= tempCheckIn) {
        // If clicked date is before check-in, restart selection
        setTempCheckIn(date);
        setTempCheckOut(null);
      } else {
        // Check if any dates in range are booked
        const datesInRange: Date[] = [];
        const current = new Date(tempCheckIn);
        while (current <= date) {
          datesInRange.push(new Date(current));
          current.setDate(current.getDate() + 1);
        }

        const hasBookedInRange = datesInRange.some(d => isDateBooked(d));
        if (hasBookedInRange) {
          // Can't select this range, restart
          setTempCheckIn(date);
          setTempCheckOut(null);
          setSelectingCheckIn(false);
        } else {
          setTempCheckOut(date);
          onDateSelect(tempCheckIn, date);
        }
      }
    }
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDayOfWeek, year, month } = getDaysInMonth(currentMonth);
    const days = [];

    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    // Actual days
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const isBooked = isDateBooked(date);
      const isPast = isDateInPast(date);
      const isInRange = isDateInRange(date);
      const isSelected = isDateSelected(date);
      const isDisabled = isBooked || isPast;

      days.push(
        <button
          key={day}
          type="button"
          onClick={() => handleDateClick(date)}
          disabled={isDisabled}
          className={`
            h-7 w-full relative flex items-center justify-center text-[10px] font-medium
            rounded transition-all duration-200
            ${isDisabled 
              ? 'cursor-not-allowed opacity-50' 
              : 'cursor-pointer hover:shadow-sm'
            }
            ${isBooked 
              ? 'bg-red-100 text-red-700 border border-red-300' 
              : isPast 
                ? 'bg-gray-100 text-gray-400' 
                : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
            }
            ${isSelected 
              ? 'ring-1 ring-[#C9A45C] bg-[#C9A45C] text-white border-[#C9A45C]' 
              : ''
            }
            ${isInRange && !isSelected && !isDisabled
              ? 'bg-[#C9A45C]/60 border-[#C9A45C] text-white font-semibold' 
              : ''
            }
          `}
        >
          <span className={isBooked ? 'line-through' : ''}>{day}</span>
          
          {/* Status indicator */}
          {!isPast && !isInRange && !isSelected && (
            <div className={`absolute bottom-0 w-0.5 h-0.5 rounded-full ${
              isBooked ? 'bg-red-500' : 'bg-green-500'
            }`} />
          )}
        </button>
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

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div 
      style={{ maxWidth: '300px', width: '300px' }}
      className="bg-white rounded-xl border border-gray-200 shadow-lg p-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1.5">
        <button
          type="button"
          onClick={previousMonth}
          className="p-0.5 hover:bg-gray-100 rounded transition-colors"
        >
          <ChevronLeft className="w-3 h-3 text-[#2A2A2A]" />
        </button>

        <h3 className="text-sm font-cormorant font-semibold text-[#0E2F2B]">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </h3>

        <button
          type="button"
          onClick={nextMonth}
          className="p-0.5 hover:bg-gray-100 rounded transition-colors"
        >
          <ChevronRight className="w-3 h-3 text-[#2A2A2A]" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-1.5 mb-1.5 text-[9px]">
        <div className="flex items-center gap-0.5">
          <div className="w-2 h-2 bg-green-50 border border-green-200 rounded" />
          <span className="text-gray-600">Available</span>
        </div>
        <div className="flex items-center gap-0.5">
          <div className="w-2 h-2 bg-red-100 border border-red-300 rounded" />
          <span className="text-gray-600">Booked</span>
        </div>
        <div className="flex items-center gap-0.5">
          <div className="w-2 h-2 bg-[#C9A45C] rounded" />
          <span className="text-gray-600">Selected</span>
        </div>
      </div>

      {/* Selection Status */}
      {tempCheckIn && (
        <div className="mb-1.5 p-1 bg-[#FAF8F4] rounded border border-[#C9A45C]/30">
          <p className="text-[9px] text-[#2A2A2A]">
            {tempCheckOut ? (
              <>
                <strong className="text-[#C9A45C]">Selected:</strong> {tempCheckIn.toLocaleDateString()} - {tempCheckOut.toLocaleDateString()}
              </>
            ) : (
              <>
                <strong className="text-[#C9A45C]">Check-in:</strong> {tempCheckIn.toLocaleDateString()} • Now select check-out
              </>
            )}
          </p>
        </div>
      )}

      {/* Week days */}
      <div className="grid grid-cols-7 gap-0.5 mb-0.5">
        {weekDays.map(day => (
          <div key={day} className="text-center text-[8px] font-semibold text-gray-500 uppercase">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {loading ? (
          <div className="col-span-7 text-center py-2 text-gray-500 text-[10px]">
            Loading...
          </div>
        ) : (
          renderCalendar()
        )}
      </div>

      {/* Clear selection */}
      {(tempCheckIn || tempCheckOut) && (
        <button
          type="button"
          onClick={() => {
            setTempCheckIn(null);
            setTempCheckOut(null);
            setSelectingCheckIn(true);
          }}
          className="w-full mt-1.5 px-1.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] rounded transition-colors flex items-center justify-center gap-1"
        >
          <X className="w-2.5 h-2.5" />
          Clear
        </button>
      )}
    </div>
  );
}