import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import

import { Calendar, MapPin, Users, ChevronLeft, ChevronRight, X, Info } from 'lucide-react';
// Removed motion to fix CSP issue
import { projectId, publicAnonKey } from '../utils/supabase/info';
import { Spinner } from './ui/Spinner';

interface RoomBookingCalendarProps {
  wingId: string;
  roomNumber: number;
  roomName: string;
  basePrice: number;
  onBookNow?: (checkIn: Date, checkOut: Date) => void;
}

interface AvailabilityData {
  [dateKey: string]: boolean; // true = available, false = booked
}

export function RoomBookingCalendar({ 
  wingId, 
  roomNumber, 
  roomName, 
  basePrice,
  onBookNow 
}: RoomBookingCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedCheckIn, setSelectedCheckIn] = useState<Date | null>(null);
  const [selectedCheckOut, setSelectedCheckOut] = useState<Date | null>(null);
  const [availability, setAvailability] = useState<AvailabilityData>({});
  const [loading, setLoading] = useState(true);
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);

  // Load availability for the current month
  useEffect(() => {
    loadAvailability();
  }, [currentMonth, wingId, roomNumber]);

  const loadAvailability = async () => {
    setLoading(true);
    try {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      const startDate = formatDate(firstDay);
      const endDate = formatDate(lastDay);

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/availability/check?` +
        `wingId=${wingId}&roomNumber=${roomNumber}&startDate=${startDate}&endDate=${endDate}`,
        {
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setAvailability(data.availability || {});
      }
    } catch (error) {
      console.error('Error loading availability:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: Date): string => {
    return date.toISOString().split('T')[0];
  };

  const isDateAvailable = (date: Date): boolean => {
    const dateKey = formatDate(date);
    return availability[dateKey] !== false; // Default to available if not in data
  };

  const isDateInPast = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const isDateSelected = (date: Date): boolean => {
    if (!selectedCheckIn || !selectedCheckOut) return false;
    return date >= selectedCheckIn && date <= selectedCheckOut;
  };

  const isDateInRange = (date: Date): boolean => {
    if (!selectedCheckIn || !hoveredDate) return false;
    if (selectedCheckOut) return false;
    const start = selectedCheckIn < hoveredDate ? selectedCheckIn : hoveredDate;
    const end = selectedCheckIn < hoveredDate ? hoveredDate : selectedCheckIn;
    return date >= start && date <= end;
  };

  const handleDateClick = (date: Date) => {
    if (isDateInPast(date) || !isDateAvailable(date)) return;

    if (!selectedCheckIn || (selectedCheckIn && selectedCheckOut)) {
      // Start new selection
      setSelectedCheckIn(date);
      setSelectedCheckOut(null);
    } else {
      // Complete selection
      if (date > selectedCheckIn) {
        setSelectedCheckOut(date);
      } else {
        // Swap if selected in wrong order
        setSelectedCheckOut(selectedCheckIn);
        setSelectedCheckIn(date);
      }
    }
  };

  const getDaysInMonth = (): Date[] => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: Date[] = [];

    // Add empty cells for days before the first day
    const firstDayOfWeek = firstDay.getDay();
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(new Date(0)); // Placeholder
    }

    // Add all days in the month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
  };

  const calculateNights = (): number => {
    if (!selectedCheckIn || !selectedCheckOut) return 0;
    const diff = selectedCheckOut.getTime() - selectedCheckIn.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const calculateTotal = (): number => {
    return calculateNights() * basePrice;
  };

  const handleBookNow = () => {
    if (selectedCheckIn && selectedCheckOut && onBookNow) {
      onBookNow(selectedCheckIn, selectedCheckOut);
    }
  };

  const days = getDaysInMonth();
  const nights = calculateNights();
  const total = calculateTotal();

  return (
    <div className="bg-white rounded-2xl border-2 border-warm-grey/20 p-6 shadow-lg">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-serif font-bold text-emerald mb-1">
            Check Availability
          </h3>
          <p className="text-sm text-warm-grey">
            Select your check-in and check-out dates
          </p>
        </div>
        <div className="bg-gold/10 rounded-full p-3">
          <Calendar className="w-6 h-6 text-gold" />
        </div>
      </div>

      {/* Price Display */}
      <div className="bg-ivory rounded-xl p-4 mb-6">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-3xl font-bold text-emerald">${basePrice}</span>
            <span className="text-warm-grey ml-2">per night</span>
          </div>
          {nights > 0 && (
            <div className="text-right">
              <div className="text-sm text-warm-grey">{nights} {nights === 1 ? 'night' : 'nights'}</div>
              <div className="text-xl font-bold text-gold">${total} total</div>
            </div>
          )}
        </div>
      </div>

      {/* Calendar Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={previousMonth}
          className="px-4 py-2 text-emerald hover:bg-ivory rounded-lg transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Previous
        </button>
        <h4 className="text-lg font-semibold text-charcoal">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h4>
        <button
          onClick={nextMonth}
          className="px-4 py-2 text-emerald hover:bg-ivory rounded-lg transition-colors"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="mb-6">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-xs font-semibold text-warm-grey py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner className="w-8 h-8 text-gold animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {days.map((date, index) => {
              if (date.getTime() === 0) {
                return <div key={index} />; // Empty cell
              }

              const isPast = isDateInPast(date);
              const isAvailable = isDateAvailable(date);
              const isBooked = !isAvailable && !isPast;
              const isSelected = isDateSelected(date);
              const inRange = isDateInRange(date);
              const isCheckIn = selectedCheckIn && formatDate(date) === formatDate(selectedCheckIn);
              const isCheckOut = selectedCheckOut && formatDate(date) === formatDate(selectedCheckOut);

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleDateClick(date)}
                  onMouseEnter={() => setHoveredDate(date)}
                  onMouseLeave={() => setHoveredDate(null)}
                  disabled={isPast || isBooked}
                  className={`
                    aspect-square relative flex items-center justify-center rounded-xl text-sm font-medium
                    transition-all duration-200
                    ${isPast 
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed opacity-50' 
                      : isBooked
                        ? 'bg-red-100 text-red-700 border border-red-300 cursor-not-allowed'
                        : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 cursor-pointer'
                    }
                    ${(isCheckIn || isCheckOut)
                      ? 'ring-1 ring-[#C9A45C] ring-offset-1 bg-[#C9A45C] text-white border-[#C9A45C] hover:bg-[#C9A45C]' 
                      : ''
                    }
                    ${(isSelected || inRange) && !isCheckIn && !isCheckOut && !isBooked && !isPast
                      ? 'bg-[#C9A45C]/60 border-[#C9A45C] text-white font-semibold' 
                      : ''
                    }
                  `}
                >
                  <span className={isBooked ? 'line-through' : ''}>{date.getDate()}</span>
                  
                  {/* Status indicator dot */}
                  {!isPast && !isSelected && !isCheckIn && !isCheckOut && (
                    <div className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${
                      isBooked ? 'bg-red-500' : 'bg-green-500'
                    }`} />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-warm-grey mb-6 pb-6 border-b border-warm-grey/20">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-50 border-2 border-green-200 rounded"></div>
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-100 border-2 border-red-300 rounded"></div>
          <span>Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-[#C9A45C] rounded"></div>
          <span>Selected</span>
        </div>
      </div>

      {/* Selection Summary */}
      {selectedCheckIn && (
        <div className="bg-ivory rounded-xl p-4 mb-4">
          <h4 className="font-semibold text-emerald mb-3">Your Selection</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-warm-grey">Check-in:</span>
              <span className="font-semibold text-charcoal">
                {selectedCheckIn.toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </span>
            </div>
            {selectedCheckOut && (
              <>
                <div className="flex justify-between">
                  <span className="text-warm-grey">Check-out:</span>
                  <span className="font-semibold text-charcoal">
                    {selectedCheckOut.toLocaleDateString('en-US', { 
                      weekday: 'short', 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                </div>
                <div className="h-px bg-warm-grey/20 my-2"></div>
                <div className="flex justify-between items-baseline">
                  <span className="text-warm-grey">{nights} {nights === 1 ? 'night' : 'nights'} × ${basePrice}</span>
                  <span className="text-2xl font-bold text-gold">${total}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Book Now Button */}
      <button
        onClick={handleBookNow}
        disabled={!selectedCheckIn || !selectedCheckOut}
        className={`
          w-full py-4 rounded-xl font-semibold text-lg transition-all
          ${selectedCheckIn && selectedCheckOut
            ? 'bg-[#C9A45C] text-white hover:bg-[#B8934D] shadow-lg hover:shadow-xl'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }
        `}
      >
        {selectedCheckIn && selectedCheckOut ? `Book Now - $${total}` : 'Select Dates to Book'}
      </button>

      {/* Info Notice */}
      <div className="mt-4 flex items-start gap-2 text-xs text-warm-grey bg-blue-50 rounded-lg p-3">
        <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <p>
          <strong>Check-in:</strong> From 2:00 PM • <strong>Check-out:</strong> Before 11:00 AM
        </p>
      </div>
    </div>
  );
}