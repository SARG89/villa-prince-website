import { useState, useEffect } from 'react';
import { 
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

interface RoomSelectorProps {
  wingId: string;
  wingName: string;
  onSelectRoom?: (room: IndividualRoom) => void;
  onShowComparison?: () => void;
}

export function RoomSelector({ wingId, wingName, onSelectRoom, onShowComparison }: RoomSelectorProps) {
  const rooms = getRoomsByWing(wingId);
  const [selectedRoom, setSelectedRoom] = useState<number | null>(null);

  // If only one room, no need for selection
  if (rooms.length === 1) {
    return null;
  }

  const handleSelectRoom = (room: IndividualRoom) => {
    setSelectedRoom(room.roomNumber);
    if (onSelectRoom) {
      onSelectRoom(room);
    }
  };

  return (
    <div className="mb-12">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-serif text-[var(--charcoal)] mb-3">
          Choose Your Room in {wingName}
        </h2>
        <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
          {wingName} has {rooms.length} individual rooms, each with unique features and views. 
          Select the one that best suits your needs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {rooms.map((room, index) => (
          <div
            key={room.roomNumber}
            className={`relative border-2 rounded-[8px] overflow-hidden cursor-pointer transition-all ${
              selectedRoom === room.roomNumber
                ? 'border-[var(--gold)] shadow-lg'
                : 'border-gray-200 hover:border-[var(--gold)]/50'
            }`}
            onClick={() => handleSelectRoom(room)}
          >
            {/* Popular Badge */}
            {room.popularityScore && room.popularityScore >= 9 && (
              <div className="absolute top-4 right-4 z-10 bg-[var(--gold)] text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Most Popular
              </div>
            )}

            {/* Selected Badge */}
            {selectedRoom === room.roomNumber && (
              <div className="absolute top-4 left-4 z-10 bg-[var(--emerald)] text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                <Check className="w-3 h-3" />
                Selected
              </div>
            )}

            {/* Image */}
            <div className="relative h-48 overflow-hidden">
              <img
                src={room.images[0]}
                alt={room.roomName}
                className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              
              {/* Room Number Badge */}
              <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-[6px]">
                <span className="text-[var(--charcoal)] font-semibold text-sm">
                  Room {room.roomNumber}
                </span>
              </div>
            </div>

            {/* Content */}
            <div className="p-5">
              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                  <Maximize className="w-4 h-4 text-[var(--gold)]" />
                  <span>{room.size}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                  <Bed className="w-4 h-4 text-[var(--gold)]" />
                  <span>{room.bedType}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                  <Eye className="w-4 h-4 text-[var(--gold)]" />
                  <span>{room.view}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                  <MapPin className="w-4 h-4 text-[var(--gold)]" />
                  <span>{room.floor}</span>
                </div>
              </div>

              {/* Unique Features */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-[var(--charcoal)] mb-2">
                  What makes this room special:
                </h4>
                <ul className="space-y-1">
                  {room.uniqueFeatures.slice(0, 3).map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[var(--gray-text)]">
                      <Check className="w-3 h-3 text-[var(--gold)] flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                  {room.uniqueFeatures.length > 3 && (
                    <li className="text-xs text-[var(--gold)] font-medium">
                      +{room.uniqueFeatures.length - 3} more features
                    </li>
                  )}
                </ul>
              </div>

              {/* Key Amenities */}
              <div className="flex flex-wrap gap-2 mb-4">
                {room.hasBalcony && (
                  <span className="px-2 py-1 bg-[var(--ivory)] text-[var(--charcoal)] text-xs rounded-[4px]">
                    Balcony
                  </span>
                )}
                {room.hasKitchenette && (
                  <span className="px-2 py-1 bg-[var(--ivory)] text-[var(--charcoal)] text-xs rounded-[4px]">
                    Kitchenette
                  </span>
                )}
                <span className="px-2 py-1 bg-[var(--ivory)] text-[var(--charcoal)] text-xs rounded-[4px]">
                  {room.bathroomType.includes('bathtub') ? 'Bathtub' : 'Shower'}
                </span>
              </div>

              {/* Price */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div>
                  <span className="text-2xl font-serif text-[var(--gold)] font-bold">
                    ${room.basePrice}
                  </span>
                  <span className="text-sm text-[var(--gray-text)]">/night</span>
                </div>
                <button
                  className={`px-4 py-2 rounded-[8px] font-semibold text-sm transition-all flex items-center gap-1 ${
                    selectedRoom === room.roomNumber
                      ? 'bg-[var(--emerald)] text-white'
                      : 'bg-[var(--gold)] text-white hover:bg-[var(--gold)]/90'
                  }`}
                >
                  {selectedRoom === room.roomNumber ? 'Selected' : 'Select'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Link */}
      <div className="text-center mt-8">
        <p className="text-sm text-[var(--gray-text)] mb-2">
          Not sure which room to choose?
        </p>
        <button 
          onClick={onShowComparison}
          className="text-[var(--gold)] font-semibold hover:underline text-sm flex items-center gap-1 mx-auto"
        >
          Compare all rooms side-by-side
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}