import { useState } from 'react';
import { Check, X, Users, Maximize, Bed, Eye, MessageCircle } from 'lucide-react';
import { rooms, Room } from '../utils/roomsData';

interface RoomComparisonProps {
  onBookNow?: () => void; // ✅ NEW: Trigger booking widget
}

export function RoomComparison({ onBookNow }: RoomComparisonProps) {
  const [selectedRooms, setSelectedRooms] = useState<string[]>([rooms[0].id, rooms[1].id]);
  const [isOpen, setIsOpen] = useState(false);

  const toggleRoom = (roomId: string) => {
    if (selectedRooms.includes(roomId)) {
      if (selectedRooms.length > 1) {
        setSelectedRooms(selectedRooms.filter(id => id !== roomId));
      }
    } else {
      if (selectedRooms.length < 4) {
        setSelectedRooms([...selectedRooms, roomId]);
      }
    }
  };

  const getSelectedRoomData = (): Room[] => {
    return selectedRooms.map(id => rooms.find(r => r.id === id)!).filter(Boolean);
  };

  const comparisonFeatures = [
    { key: 'price', label: 'Price per Night', icon: '💰' },
    { key: 'maxOccupancy', label: 'Max Guests', icon: <Users className="w-4 h-4" /> },
    { key: 'bedConfiguration', label: 'Bed Configuration', icon: <Bed className="w-4 h-4" /> },
    { key: 'size', label: 'Size', icon: <Maximize className="w-4 h-4" /> },
    { key: 'view', label: 'View', icon: <Eye className="w-4 h-4" /> },
  ];

  const selectedRoomsData = getSelectedRoomData();

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Compare Our Wings</h3>
            <p className="text-gray-600">
              Select up to 4 wings to compare features, pricing, and amenities
            </p>
          </div>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden bg-emerald-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-emerald-700 transition-colors"
          >
            {isOpen ? 'Close' : 'Compare'}
          </button>
        </div>
      </div>

      {/* Room Selector */}
      <div className="p-6 bg-gray-50 border-b border-gray-200">
        <p className="text-sm font-medium text-gray-700 mb-3">
          Select rooms to compare ({selectedRooms.length}/4):
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {rooms.map(room => (
            <button
              key={room.id}
              onClick={() => toggleRoom(room.id)}
              className={`
                p-4 rounded-lg border-2 transition-all text-left
                ${selectedRooms.includes(room.id)
                  ? 'border-emerald-500 bg-emerald-50 shadow-md'
                  : 'border-gray-200 hover:border-emerald-300 bg-white'
                }
                ${!selectedRooms.includes(room.id) && selectedRooms.length >= 4
                  ? 'opacity-50 cursor-not-allowed'
                  : ''
                }
              `}
              disabled={!selectedRooms.includes(room.id) && selectedRooms.length >= 4}
            >
              <div className="font-semibold text-gray-900 text-sm mb-1">
                {room.shortName}
              </div>
              <div className="text-xs text-emerald-600 font-semibold">
                {room.priceDisplay}/night
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <div className={`overflow-x-auto ${isOpen ? 'block' : 'hidden md:block'}`}>
        <table className="w-full min-w-[640px]">
          {/* ✅ FIX: Added min-w-[640px] to ensure table is wide enough for mobile horizontal scroll */}
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left p-4 font-semibold text-gray-700 border-b border-gray-200 sticky left-0 bg-gray-50 z-10">
                {/* ✅ FIX: Made first column sticky on mobile */}
                Feature
              </th>
              {selectedRoomsData.map(room => (
                <th
                  key={room.id}
                  className="p-4 text-center border-b border-gray-200 min-w-[160px]"
                >
                  {/* ✅ FIX: Added min-width to each column */}
                  <div className="font-semibold text-gray-900">{room.shortName}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Images */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 sticky left-0 bg-white z-10">Image</td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4">
                  <img
                    src={room.image}
                    alt={room.name}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                </td>
              ))}
            </tr>

            {/* Price */}
            <tr className="border-b border-gray-200 bg-emerald-50">
              <td className="p-4 font-medium text-gray-700">Price per Night</td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center">
                  <div className="text-2xl font-bold text-emerald-700">
                    {room.priceDisplay}
                  </div>
                </td>
              ))}
            </tr>

            {/* Max Occupancy */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Max Guests
              </td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center font-semibold text-gray-900">
                  {room.maxOccupancy} guests
                </td>
              ))}
            </tr>

            {/* Bed Configuration */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                <Bed className="w-4 h-4" />
                Bed Configuration
              </td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center text-gray-700">
                  {room.bedConfiguration}
                </td>
              ))}
            </tr>

            {/* Size */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                <Maximize className="w-4 h-4" />
                Size
              </td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center text-gray-700">
                  {room.size}
                </td>
              ))}
            </tr>

            {/* View */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                <Eye className="w-4 h-4" />
                View
              </td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center text-gray-700">
                  {room.view}
                </td>
              ))}
            </tr>

            {/* Personality */}
            <tr className="border-b border-gray-200 bg-gray-50">
              <td className="p-4 font-medium text-gray-700 flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Personality
              </td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center text-sm text-gray-600 italic">
                  {room.personality}
                </td>
              ))}
            </tr>

            {/* Amenities */}
            <tr className="border-b border-gray-200">
              <td className="p-4 font-medium text-gray-700 align-top">Key Amenities</td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4">
                  <ul className="space-y-2">
                    {room.amenities.slice(0, 5).map((amenity, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm text-gray-700">
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>{amenity.label}</span>
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>

            {/* Action Buttons */}
            <tr>
              <td className="p-4 font-medium text-gray-700">Book Now</td>
              {selectedRoomsData.map(room => (
                <td key={room.id} className="p-4 text-center">
                  <button
                    onClick={() => {
                      // ✅ NEW: First trigger booking widget if available
                      if (onBookNow) {
                        onBookNow();
                      } else {
                        // Fallback to room details page
                        window.location.hash = `/rooms/${room.slug}`;
                      }
                    }}
                    className="inline-block bg-emerald-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-emerald-700 transition-colors text-sm touch-manipulation"
                  >
                    Book Now
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mobile Footer */}
      <div className="p-4 bg-gray-50 md:hidden text-center text-sm text-gray-600">
        Scroll horizontally to see all features
      </div>
    </div>
  );
}