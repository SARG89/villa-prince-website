import { useState, useEffect } from 'react';
import { useInView } from '../../hooks/useInView';
// Removed motion to fix CSP issue
import {
  IndividualRoom,
  getRoomByWingAndNumber,
} from '../../utils/individualRoomsData';
import { Room, getRoomBySlug } from '../../utils/roomsData';
import { Bed, Users, Maximize2, MapPin, Check, Star, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { RoomBookingCalendar } from '../RoomBookingCalendar';

interface IndividualRoomDetailProps {
  wingId: string;
  roomNumber: number;
  onBack: () => void;
  onBookNow: (room: IndividualRoom, checkIn?: Date, checkOut?: Date, guests?: number) => void;
}

export function IndividualRoomDetail({ wingId, roomNumber, onBack, onBookNow }: IndividualRoomDetailProps) {
  const [room, setRoom] = useState<IndividualRoom | null>(null);
  const [wing, setWing] = useState<Room | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showGallery, setShowGallery] = useState(false);

  useEffect(() => {
    const individualRoom = getRoomByWingAndNumber(wingId, roomNumber);
    const wingData = getRoomBySlug(`${wingId}-wing`);
    setRoom(individualRoom || null);
    setWing(wingData || null);
  }, [wingId, roomNumber]);

  if (!room || !wing) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-cormorant text-[#2A2A2A] mb-2">Room Not Found</h2>
          <button
            onClick={onBack}
            className="text-[#C9A45C] hover:underline"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % room.images.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + room.images.length) % room.images.length);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4]">
      {/* Back Button */}
      <div className="bg-[#0E2F2B] text-white py-4 px-6">
        <button
          onClick={onBack}
          className="flex items-center gap-2 hover:text-[#C9A45C] transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <span>Back to {wing.name}</span>
        </button>
      </div>

      {/* Hero Image Section */}
      <div className="relative h-[60vh] overflow-hidden group">
        <img
          key={currentImageIndex}
          src={room.images[currentImageIndex]}
          alt={room.roomName}
          className="w-full h-full object-cover"
        />
        
        {/* Image Navigation */}
        {room.images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="w-6 h-6 text-[#0E2F2B]" />
            </button>
            <button
              onClick={nextImage}
              className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-3 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="w-6 h-6 text-[#0E2F2B]" />
            </button>
          </>
        )}

        {/* View Gallery Button */}
        <button
          onClick={() => setShowGallery(true)}
          className="absolute bottom-6 right-6 bg-[#C9A45C] text-white px-6 py-3 rounded-full hover:bg-[#B8935A] transition-colors shadow-lg"
        >
          View All Photos ({room.images.length})
        </button>

        {/* Popularity Badge */}
        {room.popularityScore && room.popularityScore >= 8 && (
          <div className="absolute top-6 left-6 bg-[#C9A45C] text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg">
            <Star className="w-4 h-4 fill-current" />
            <span className="font-medium">Popular Choice</span>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-3 gap-12">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div>
              <h1 className="text-4xl md:text-5xl font-cormorant text-[#0E2F2B] mb-2">
                {room.roomName}
              </h1>
              <p className="text-[#7A7A7A] mb-6 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                {room.floor} • {room.view}
              </p>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-white p-4 rounded-xl shadow-sm">
                  <Maximize2 className="w-5 h-5 text-[#C9A45C] mb-2" />
                  <p className="text-sm text-[#7A7A7A]">Size</p>
                  <p className="font-semibold text-[#2A2A2A]">{room.size}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm">
                  <Bed className="w-5 h-5 text-[#C9A45C] mb-2" />
                  <p className="text-sm text-[#7A7A7A]">Bed Type</p>
                  <p className="font-semibold text-[#2A2A2A]">{room.bedType}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm">
                  <Users className="w-5 h-5 text-[#C9A45C] mb-2" />
                  <p className="text-sm text-[#7A7A7A]">Guests</p>
                  <p className="font-semibold text-[#2A2A2A]">Up to {room.maxOccupancy}</p>
                </div>
              </div>

              {/* Description */}
              <div className="mb-8">
                <h2 className="text-2xl font-cormorant text-[#0E2F2B] mb-4">About This Room</h2>
                <p className="text-[#2A2A2A] leading-relaxed mb-4">
                  {room.description || `Experience comfort and style in ${room.roomName}. This thoughtfully designed room offers the perfect retreat for your stay at Villa Prince.`}
                </p>
                <p className="text-[#2A2A2A] leading-relaxed">
                  Part of {wing.name}, this room shares access to all the wing's amenities while maintaining its own unique character and charm.
                </p>
              </div>

              {/* Unique Features */}
              <div className="mb-8">
                <h2 className="text-2xl font-cormorant text-[#0E2F2B] mb-4">What Makes This Room Special</h2>
                <div className="grid md:grid-cols-2 gap-3">
                  {room.uniqueFeatures.map((feature, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-[#C9A45C]/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-[#C9A45C]" />
                      </div>
                      <span className="text-[#2A2A2A]">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bathroom & Additional Info */}
              <div className="mb-8">
                <h2 className="text-2xl font-cormorant text-[#0E2F2B] mb-4">Room Details</h2>
                <div className="bg-white p-6 rounded-xl shadow-sm space-y-4">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <span className="text-[#7A7A7A]">Bathroom</span>
                    <span className="text-[#2A2A2A] font-medium">{room.bathroomType}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                    <span className="text-[#7A7A7A]">Balcony</span>
                    <span className="text-[#2A2A2A] font-medium">{room.hasBalcony ? 'Private Balcony' : 'No Balcony'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[#7A7A7A]">Kitchenette</span>
                    <span className="text-[#2A2A2A] font-medium">{room.hasKitchenette ? 'Yes' : 'Shared Kitchen Access'}</span>
                  </div>
                </div>
              </div>

              {/* Wing Amenities */}
              <div>
                <h2 className="text-2xl font-cormorant text-[#0E2F2B] mb-4">Wing Amenities Included</h2>
                <div className="grid md:grid-cols-2 gap-3">
                  {wing.amenities.slice(0, 6).map((amenity, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-[#0E2F2B]/10 flex items-center justify-center">
                        <Check className="w-3 h-3 text-[#0E2F2B]" />
                      </div>
                      <span className="text-[#2A2A2A]">{amenity.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Booking Card */}
          <div className="lg:col-span-1">
            <div
              className="bg-white rounded-2xl shadow-lg p-8 sticky top-24"
            >
              <div className="mb-6">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-4xl font-cormorant text-[#C9A45C]">${room.basePrice}</span>
                  <span className="text-[#7A7A7A]">/ night</span>
                </div>
                <p className="text-sm text-[#7A7A7A]">Best rate guaranteed</p>
              </div>

              <button
                onClick={() => onBookNow(room)}
                className="w-full bg-[#C9A45C] text-white py-4 rounded-xl hover:bg-[#B8935A] transition-all transform hover:scale-[1.02] mb-4 font-medium text-lg"
              >
                Book This Room
              </button>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <span className="text-[#7A7A7A]">Free cancellation</span>
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                  <span className="text-[#7A7A7A]">Instant confirmation</span>
                  <Check className="w-4 h-4 text-green-600" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#7A7A7A]">Best price guarantee</span>
                  <Check className="w-4 h-4 text-green-600" />
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-100">
                <p className="text-xs text-[#7A7A7A] text-center">
                  Secure booking • No hidden fees • Pay at property
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Booking Calendar - Full Width Section */}
        <div className="mt-16">
          <RoomBookingCalendar
            wingId={room.wingId}
            roomNumber={room.roomNumber}
            roomName={room.roomName}
            basePrice={room.basePrice}
            onBookNow={(checkIn, checkOut) => {
              // When dates are selected, book this specific room with those dates
              onBookNow(room, checkIn, checkOut);
            }}
          />
        </div>
      </div>

      {/* Gallery Modal */}
      {showGallery && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-6"
          onClick={() => setShowGallery(false)}
          style={{ zoom: 1.33333 }}
        >
          <button
            onClick={() => setShowGallery(false)}
            className="absolute top-6 right-6 text-white hover:text-[#C9A45C] transition-colors"
          >
            <X className="w-8 h-8" />
          </button>

          <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()} style={{ zoom: 0.55 }}>
            <div className="relative aspect-video mb-6">
              <img
                src={room.images[currentImageIndex]}
                alt={`${room.roomName} - Photo ${currentImageIndex + 1}`}
                className="w-full h-full object-contain rounded-lg"
              />
              
              {room.images.length > 1 && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 p-3 rounded-full backdrop-blur-sm"
                  >
                    <ChevronLeft className="w-6 h-6 text-white" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 p-3 rounded-full backdrop-blur-sm"
                  >
                    <ChevronRight className="w-6 h-6 text-white" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Grid */}
            <div className="grid grid-cols-6 gap-3">
              {room.images.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentImageIndex(index)}
                  className={`aspect-square rounded-lg overflow-hidden ${
                    index === currentImageIndex ? 'ring-2 ring-[#C9A45C]' : 'opacity-60 hover:opacity-100'
                  } transition-all`}
                >
                  <img src={img} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}