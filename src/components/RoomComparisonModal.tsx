import { useState } from 'react';
import { 
  X, 
  Check, 
  Bed, 
  Users, 
  Maximize, 
  Eye, 
  MapPin,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { IndividualRoom, getRoomsByWing } from '../utils/individualRoomsData';

interface RoomComparisonModalProps {
  wingId: string;
  isOpen: boolean;
  onClose: () => void;
  onSelectRoom?: (room: IndividualRoom) => void;
}

export function RoomComparisonModal({ 
  wingId, 
  isOpen, 
  onClose, 
  onSelectRoom 
}: RoomComparisonModalProps) {
  const rooms = getRoomsByWing(wingId);

  const handleSelect = (room: IndividualRoom) => {
    if (onSelectRoom) {
      onSelectRoom(room);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
        style={{ zoom: 1.33333 }}
      />

      {/* Modal */}
      <div
        className="fixed inset-4 md:inset-8 bg-white rounded-[12px] z-50 overflow-hidden flex flex-col"
        style={{ zoom: 0.55 }}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between bg-[var(--ivory)]">
          <div>
            <h2 className="text-2xl font-serif text-[var(--charcoal)] mb-1">
              Compare Rooms
            </h2>
            <p className="text-sm text-[var(--gray-text)]">
              Side-by-side comparison to help you choose
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5 text-[var(--charcoal)]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-auto p-6">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="sticky left-0 bg-white z-10 p-4 text-left border-b-2 border-gray-200 w-48">
                    <span className="text-sm font-semibold text-[var(--charcoal)]">
                      Feature
                    </span>
                  </th>
                  {rooms.map((room) => (
                    <th key={room.roomNumber} className="p-4 border-b-2 border-gray-200 min-w-[280px]">
                      <div className="text-center">
                        <div className="relative h-32 rounded-[6px] overflow-hidden mb-3">
                          <img
                            src={room.images[0]}
                            alt={room.roomName}
                            className="w-full h-full object-cover"
                          />
                          {room.popularityScore && room.popularityScore >= 9 && (
                            <div className="absolute top-2 right-2 bg-[var(--gold)] text-white px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              Popular
                            </div>
                          )}
                        </div>
                        <h3 className="font-serif text-lg text-[var(--charcoal)] mb-1">
                          Room {room.roomNumber}
                        </h3>
                        <p className="text-2xl font-bold text-[var(--gold)] mb-2">
                          ${room.basePrice}
                          <span className="text-sm font-normal text-[var(--gray-text)]">/night</span>
                        </p>
                        <button
                          onClick={() => handleSelect(room)}
                          className="w-full px-4 py-2 bg-[var(--gold)] text-white rounded-[8px] font-semibold text-sm hover:bg-[var(--gold)]/90 transition-all flex items-center justify-center gap-1"
                        >
                          Select This Room
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* Size */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    <div className="flex items-center gap-2">
                      <Maximize className="w-4 h-4 text-[var(--gold)]" />
                      Room Size
                    </div>
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.size}
                    </td>
                  ))}
                </tr>

                {/* Bed Type */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    <div className="flex items-center gap-2">
                      <Bed className="w-4 h-4 text-[var(--gold)]" />
                      Bed Configuration
                    </div>
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.bedType}
                    </td>
                  ))}
                </tr>

                {/* Max Occupancy */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--gold)]" />
                      Max Guests
                    </div>
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.maxOccupancy} {room.maxOccupancy === 1 ? 'guest' : 'guests'}
                    </td>
                  ))}
                </tr>

                {/* View */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-[var(--gold)]" />
                      View
                    </div>
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.view}
                    </td>
                  ))}
                </tr>

                {/* Floor */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[var(--gold)]" />
                      Floor
                    </div>
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.floor}
                    </td>
                  ))}
                </tr>

                {/* Balcony */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    Balcony
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center">
                      {room.hasBalcony ? (
                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Kitchenette */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    Kitchenette
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center">
                      {room.hasKitchenette ? (
                        <Check className="w-5 h-5 text-green-600 mx-auto" />
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Bathroom Type */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm">
                    Bathroom
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 text-center text-sm text-[var(--gray-text)]">
                      {room.bathroomType}
                    </td>
                  ))}
                </tr>

                {/* Unique Features */}
                <tr className="hover:bg-[var(--ivory)]/30">
                  <td className="sticky left-0 bg-white z-10 p-4 border-b border-gray-100 font-medium text-[var(--charcoal)] text-sm align-top">
                    Special Features
                  </td>
                  {rooms.map((room) => (
                    <td key={room.roomNumber} className="p-4 border-b border-gray-100 align-top">
                      <ul className="space-y-1.5 text-left">
                        {room.uniqueFeatures.map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[var(--gray-text)]">
                            <Check className="w-3 h-3 text-[var(--gold)] flex-shrink-0 mt-0.5" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* Description */}
                {rooms.some(r => r.description) && (
                  <tr className="hover:bg-[var(--ivory)]/30">
                    <td className="sticky left-0 bg-white z-10 p-4 font-medium text-[var(--charcoal)] text-sm align-top">
                      Description
                    </td>
                    {rooms.map((room) => (
                      <td key={room.roomNumber} className="p-4 text-xs text-[var(--gray-text)] leading-relaxed">
                        {room.description || '—'}
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-[var(--ivory)]/50 text-center">
          <p className="text-sm text-[var(--gray-text)]">
            All rooms include free WiFi, air conditioning, and access to shared facilities
          </p>
        </div>
      </div>
    </>
  );
}