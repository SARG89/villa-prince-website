import { useState } from 'react';
// Removed motion to fix CSP issue
import { Bed, Users, Maximize2, Eye, Check, Star, DollarSign } from 'lucide-react';

interface IndividualRoomsListProps {
  rooms: IndividualRoom[];
  onSelectRoom: (wingId: string, roomNumber: number) => void;
}

export function IndividualRoomsList({ rooms, onSelectRoom }: IndividualRoomsListProps) {
  if (rooms.length === 0) {
    return null;
  }

  return (
    <div className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-cormorant text-[#0E2F2B] mb-4">
            Available Rooms in This Wing
          </h2>
          <p className="text-[#7A7A7A] max-w-2xl mx-auto">
            Each room has its own unique character while sharing the wing's luxurious amenities
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {rooms.map((room, index) => (
            <div
              key={`${room.wingId}-${room.roomNumber}`}
              className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300"
            >
              {/* Room Image */}
              <div className="relative h-64 overflow-hidden">
                <img
                  src={room.images[0]}
                  alt={room.roomName}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                
                {/* Popularity Badge */}
                {room.popularityScore && room.popularityScore >= 8 && (
                  <div className="absolute top-4 right-4 bg-[#C9A45C] text-white px-3 py-1 rounded-full flex items-center gap-1 text-sm shadow-lg">
                    <Star className="w-3 h-3 fill-current" />
                    <span>Popular</span>
                  </div>
                )}

                {/* Price Overlay */}
                <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full">
                  <span className="text-2xl font-cormorant text-[#C9A45C] font-bold">${room.basePrice}</span>
                  <span className="text-sm text-[#7A7A7A]">/night</span>
                </div>
              </div>

              {/* Room Details */}
              <div className="p-6">
                <h3 className="text-2xl font-cormorant text-[#0E2F2B] mb-2">
                  Room {room.roomNumber}
                </h3>
                
                <div className="flex items-center gap-2 text-sm text-[#7A7A7A] mb-4">
                  <Eye className="w-4 h-4" />
                  <span>{room.floor} • {room.view}</span>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center">
                    <Maximize2 className="w-4 h-4 text-[#C9A45C] mx-auto mb-1" />
                    <p className="text-xs text-[#7A7A7A]">{room.size}</p>
                  </div>
                  <div className="text-center">
                    <Bed className="w-4 h-4 text-[#C9A45C] mx-auto mb-1" />
                    <p className="text-xs text-[#7A7A7A]">{room.bedType}</p>
                  </div>
                  <div className="text-center">
                    <Users className="w-4 h-4 text-[#C9A45C] mx-auto mb-1" />
                    <p className="text-xs text-[#7A7A7A]">{room.maxOccupancy} guests</p>
                  </div>
                </div>

                {/* Top Features */}
                <div className="mb-4">
                  <ul className="space-y-2 text-sm text-[#2A2A2A]">
                    {room.uniqueFeatures.slice(0, 2).map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#C9A45C] mt-1">•</span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* View Details Button */}
                <button
                  onClick={() => onSelectRoom(room.wingId, room.roomNumber)}
                  className="w-full bg-[#0E2F2B] text-white py-3 rounded-xl hover:bg-[#1a4a43] transition-all group flex items-center justify-center gap-2"
                >
                  <span>View Details</span>
                  <Check className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}