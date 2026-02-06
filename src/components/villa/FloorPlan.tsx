import { useState } from 'react';
// Removed motion to fix CSP issue
import { Bed, DoorOpen, MapPin, X, Check } from 'lucide-react';
import { IndividualRoom, individualRooms } from '../../utils/individualRoomsData';

interface FloorPlanProps {
  onSelectRoom: (wingId: string, roomNumber: number) => void;
  onClose: () => void;
}

export function FloorPlan({ onSelectRoom, onClose }: FloorPlanProps) {
  const [selectedRoom, setSelectedRoom] = useState<IndividualRoom | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null);

  const getRoomColor = (room: IndividualRoom) => {
    const colors: Record<string, string> = {
      nancy: '#4A90E2',
      nicole: '#E94B7A',
      natalie: '#9B59B6',
      noreen: '#F39C12',
    };
    return colors[room.wingId] || '#C9A45C';
  };

  const handleRoomClick = (room: IndividualRoom) => {
    setSelectedRoom(room);
  };

  return (
    <div
      className="fixed inset-0 bg-gradient-to-br from-[#0E2F2B]/95 via-[#0A2420]/95 to-[#0E2F2B]/95 backdrop-blur-xl z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-7xl w-full max-h-[95vh] overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.35)] border border-white/20"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs tracking-[0.22em] uppercase text-white/70 mb-2">Villa Prince</div>
              <h2 className="text-3xl font-cormorant font-bold">Interactive Floor Plan</h2>
              <p className="text-white/80 text-sm mt-1">Click on any room to view details and book</p>
            </div>
            <button
              onClick={onClose}
              className="hover:bg-white/10 p-2 rounded-xl transition-all backdrop-blur-sm border border-white/10"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(95vh - 120px)' }}>
          {/* Legend */}
          <div className="mb-6 flex flex-wrap gap-4 justify-center bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-2xl p-4 border border-gray-100">
            {['nancy', 'nicole', 'natalie', 'noreen'].map(wingId => {
              const wingRooms = individualRooms.filter(r => r.wingId === wingId);
              if (wingRooms.length === 0) return null;
              const wingName = wingRooms[0].wingName;
              const color = getRoomColor(wingRooms[0]);
              
              return (
                <div key={wingId} className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg shadow-sm">
                  <div
                    className="w-5 h-5 rounded shadow-sm"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm font-medium text-[#2A2A2A]">{wingName}</span>
                </div>
              );
            })}
          </div>

          {/* Floor Plan Visualization - More Zoomed Out */}
          <div className="relative bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] rounded-2xl p-6 border border-gray-100 shadow-inner">
            <svg
              viewBox="0 0 1200 700"
              className="w-full h-full"
              style={{ maxHeight: '500px' }}
            >
              {/* Building Outline */}
              <rect
                x="50"
                y="50"
                width="1100"
                height="600"
                fill="none"
                stroke="#2A2A2A"
                strokeWidth="3"
                rx="10"
              />

              {/* Render Rooms */}
              {/* Nancy Wing - Bottom Left (3 rooms) */}
              {individualRooms
                .filter(r => r.wingId === 'nancy')
                .map((room, idx) => {
                  const x = 70 + (idx * 140);
                  const y = 370;
                  const key = `${room.wingId}-${room.roomNumber}`;
                  const isHovered = hoveredRoom === key;
                  
                  return (
                    <g key={key}>
                      <rect
                        x={x}
                        y={y}
                        width="130"
                        height="160"
                        fill={isHovered ? getRoomColor(room) : `${getRoomColor(room)}80`}
                        stroke={getRoomColor(room)}
                        strokeWidth="2"
                        rx="5"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredRoom(key)}
                        onMouseLeave={() => setHoveredRoom(null)}
                        onClick={() => handleRoomClick(room)}
                      />
                      <text
                        x={x + 65}
                        y={y + 70}
                        textAnchor="middle"
                        className="fill-white font-semibold text-lg pointer-events-none"
                      >
                        Room {room.roomNumber}
                      </text>
                      <text
                        x={x + 65}
                        y={y + 95}
                        textAnchor="middle"
                        className="fill-white text-sm pointer-events-none"
                      >
                        ${room.basePrice}/nt
                      </text>
                    </g>
                  );
                })}

              {/* Nicole Wing - Top Left (3 rooms) */}
              {individualRooms
                .filter(r => r.wingId === 'nicole')
                .map((room, idx) => {
                  const x = 70 + (idx * 140);
                  const y = 70;
                  const key = `${room.wingId}-${room.roomNumber}`;
                  const isHovered = hoveredRoom === key;
                  
                  return (
                    <g key={key}>
                      <rect
                        x={x}
                        y={y}
                        width="130"
                        height="160"
                        fill={isHovered ? getRoomColor(room) : `${getRoomColor(room)}80`}
                        stroke={getRoomColor(room)}
                        strokeWidth="2"
                        rx="5"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredRoom(key)}
                        onMouseLeave={() => setHoveredRoom(null)}
                        onClick={() => handleRoomClick(room)}
                      />
                      <text
                        x={x + 65}
                        y={y + 70}
                        textAnchor="middle"
                        className="fill-white font-semibold text-lg pointer-events-none"
                      >
                        Room {room.roomNumber}
                      </text>
                      <text
                        x={x + 65}
                        y={y + 95}
                        textAnchor="middle"
                        className="fill-white text-sm pointer-events-none"
                      >
                        ${room.basePrice}/nt
                      </text>
                    </g>
                  );
                })}

              {/* Natalie Wing - Right Side (1 room) */}
              {individualRooms
                .filter(r => r.wingId === 'natalie')
                .map((room) => {
                  const x = 780;
                  const y = 370;
                  const key = `${room.wingId}-${room.roomNumber}`;
                  const isHovered = hoveredRoom === key;
                  
                  return (
                    <g key={key}>
                      <rect
                        x={x}
                        y={y}
                        width="150"
                        height="160"
                        fill={isHovered ? getRoomColor(room) : `${getRoomColor(room)}80`}
                        stroke={getRoomColor(room)}
                        strokeWidth="2"
                        rx="5"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredRoom(key)}
                        onMouseLeave={() => setHoveredRoom(null)}
                        onClick={() => handleRoomClick(room)}
                      />
                      <text
                        x={x + 75}
                        y={y + 70}
                        textAnchor="middle"
                        className="fill-white font-semibold text-lg pointer-events-none"
                      >
                        Natalie Suite
                      </text>
                      <text
                        x={x + 75}
                        y={y + 95}
                        textAnchor="middle"
                        className="fill-white text-sm pointer-events-none"
                      >
                        ${room.basePrice}/nt
                      </text>
                    </g>
                  );
                })}

              {/* Noreen Wing - Top Right (2 rooms) */}
              {individualRooms
                .filter(r => r.wingId === 'noreen')
                .map((room, idx) => {
                  const x = 640 + (idx * 145);
                  const y = 70;
                  const key = `${room.wingId}-${room.roomNumber}`;
                  const isHovered = hoveredRoom === key;
                  
                  return (
                    <g key={key}>
                      <rect
                        x={x}
                        y={y}
                        width="135"
                        height="160"
                        fill={isHovered ? getRoomColor(room) : `${getRoomColor(room)}80`}
                        stroke={getRoomColor(room)}
                        strokeWidth="2"
                        rx="5"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredRoom(key)}
                        onMouseLeave={() => setHoveredRoom(null)}
                        onClick={() => handleRoomClick(room)}
                      />
                      <text
                        x={x + 67.5}
                        y={y + 70}
                        textAnchor="middle"
                        className="fill-white font-semibold text-lg pointer-events-none"
                      >
                        Room {room.roomNumber}
                      </text>
                      <text
                        x={x + 67.5}
                        y={y + 95}
                        textAnchor="middle"
                        className="fill-white text-sm pointer-events-none"
                      >
                        ${room.basePrice}/nt
                      </text>
                    </g>
                  );
                })}

              {/* Common Areas */}
              <text x="500" y="300" textAnchor="middle" className="fill-[#7A7A7A] text-2xl font-cormorant">
                Common Area
              </text>
              <text x="500" y="330" textAnchor="middle" className="fill-[#7A7A7A] text-sm">
                Lounge • Reception • Shared Kitchen
              </text>
            </svg>
          </div>

          <p className="text-center text-[#7A7A7A] text-sm mt-6">
            *This is a simplified floor plan representation. Actual layout may vary.
          </p>
        </div>

        {/* Room Detail Popup */}
        {selectedRoom && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedRoom(null)}
          >
            <div
              className="bg-white rounded-2xl max-w-md w-full max-h-[85vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-2xl font-cormorant text-[#0E2F2B] mb-1">
                    {selectedRoom.roomName}
                  </h3>
                  <p className="text-[#7A7A7A]">{selectedRoom.view}</p>
                </div>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="hover:bg-gray-100 p-2 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <img
                src={selectedRoom.images[0]}
                alt={selectedRoom.roomName}
                className="w-full h-48 object-cover rounded-xl mb-4"
              />

              <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-[#7A7A7A]">Price per night</span>
                  <span className="text-2xl font-cormorant text-[#C9A45C]">${selectedRoom.basePrice}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b">
                  <span className="text-[#7A7A7A]">Size</span>
                  <span className="text-[#2A2A2A]">{selectedRoom.size}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b">
                  <span className="text-[#7A7A7A]">Bed Type</span>
                  <span className="text-[#2A2A2A]">{selectedRoom.bedType}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#7A7A7A]">Max Guests</span>
                  <span className="text-[#2A2A2A]">{selectedRoom.maxOccupancy}</span>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="font-semibold text-[#2A2A2A] mb-2">Features</h4>
                <ul className="space-y-1">
                  {selectedRoom.uniqueFeatures.slice(0, 3).map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-[#7A7A7A]">
                      <Check className="w-4 h-4 text-[#C9A45C] mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="flex-1 border-2 border-gray-300 text-[#2A2A2A] py-3 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    onSelectRoom(selectedRoom.wingId, selectedRoom.roomNumber);
                    onClose();
                  }}
                  className="flex-1 bg-[#C9A45C] text-white py-3 rounded-xl hover:bg-[#B8935A] transition-all"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}