import { useState, useEffect } from 'react';
// Removed motion to fix CSP issue
import { 
  ArrowLeft, 
  Users, 
  Maximize, 
  Eye,
  Wifi,
  Coffee,
  Tv,
  Wind,
  Bath,
  Droplet,
  Sun,
  Shield,
  Utensils,
  Sofa,
  Sparkles,
  ShowerHead,
  Book,
  Moon,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getRoomBySlug, getRelatedRooms } from '../utils/roomsData';
import { useInView } from '../hooks/useInView';
import { RoomSEO } from './RoomSEO';
import { RoomAvailabilityCalendar } from './RoomAvailabilityCalendar';
import { RoomReviews } from './RoomReviews';
import { RoomSelector } from './RoomSelector';
import { RoomComparisonModal } from './RoomComparisonModal';
import { IndividualRoom } from '../utils/individualRoomsData';

const iconMap: Record<string, any> = {
  wifi: Wifi,
  coffee: Coffee,
  tv: Tv,
  wind: Wind,
  bath: Bath,
  droplet: Droplet,
  sun: Sun,
  shield: Shield,
  utensils: Utensils,
  users: Users,
  sofa: Sofa,
  sparkles: Sparkles,
  shower: ShowerHead,
  book: Book,
  moon: Moon,
  maximize: Maximize,
};

interface RoomDetailProps {
  slug?: string;
  onNavigateHome: () => void;
  onNavigateToRoom: (slug: string) => void;
  onSelectIndividualRoom?: (wingId: string, roomNumber: number) => void;
}

export function RoomDetail({ slug, onNavigateHome, onNavigateToRoom, onSelectIndividualRoom }: RoomDetailProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.1 });
  const [selectedIndividualRoom, setSelectedIndividualRoom] = useState<IndividualRoom | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  const room = slug ? getRoomBySlug(slug) : undefined;

  // Scroll to top when component mounts
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-serif text-[var(--charcoal)] mb-4">Room Not Found</h1>
          <button 
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-[var(--gold)] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  const relatedRooms = getRelatedRooms(room.id);

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % room.gallery.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + room.gallery.length) % room.gallery.length);
  };

  const handleWhatsAppBooking = () => {
    const message = encodeURIComponent(
      `Hi! I'm interested in booking ${room.name} at $${room.price}/night. Can you help me with availability?`
    );
    window.open(`https://wa.me/263772000000?text=${message}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-white">
      {/* SEO Meta Tags */}
      <RoomSEO room={room} />
      
      {/* Back Navigation */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[var(--gray-medium)]">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onNavigateHome}
              className="flex items-center gap-2 text-[var(--charcoal)] hover:text-[var(--gold)] transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-semibold">Back to Rooms</span>
            </button>
            
            {/* Breadcrumbs */}
            <nav className="hidden md:flex items-center gap-2 text-sm text-[var(--gray-text)]">
              <button onClick={onNavigateHome} className="hover:text-[var(--gold)] transition-colors">
                Home
              </button>
              <span>/</span>
              <button 
                onClick={() => {
                  onNavigateHome();
                  setTimeout(() => {
                    document.getElementById('rooms')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }} 
                className="hover:text-[var(--gold)] transition-colors"
              >
                Rooms
              </button>
              <span>/</span>
              <span className="text-[var(--charcoal)] font-semibold">{room.shortName}</span>
            </nav>
          </div>
        </div>
      </div>

      {/* Hero Gallery */}
      <section className="relative h-[70vh] bg-[var(--charcoal)]">
        <div className="absolute inset-0">
          <img
            key={currentImageIndex}
            src={room.gallery[currentImageIndex]}
            alt={`${room.name} - Image ${currentImageIndex + 1}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
        </div>

        {/* Gallery Navigation */}
        {room.gallery.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-6 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-3 rounded-full shadow-lg transition-all z-10"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6 text-[var(--charcoal)]" />
            </button>
            <button
              onClick={nextImage}
              className="absolute right-6 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-3 rounded-full shadow-lg transition-all z-10"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6 text-[var(--charcoal)]" />
            </button>
          </>
        )}

        {/* Room Title Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-8 lg:p-12">
          <div className="max-w-7xl mx-auto">
            <div>
              <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
                {room.personality}
              </span>
              <h1 className="text-5xl md:text-6xl font-serif text-white mt-2 mb-4">
                {room.name}
              </h1>
              <p className="text-white/90 text-lg max-w-2xl">
                {room.description}
              </p>
            </div>
          </div>
        </div>

        {/* Gallery Indicators */}
        {room.gallery.length > 1 && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {room.gallery.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentImageIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentImageIndex 
                    ? 'bg-white w-8' 
                    : 'bg-white/50 hover:bg-white/75'
                }`}
                aria-label={`Go to image ${index + 1}`}
              />
            ))}
          </div>
        )}
      </section>

      {/* Main Content */}
      <section className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="grid lg:grid-cols-3 gap-12">
            {/* Left Column - Room Details */}
            <div className="lg:col-span-2 space-y-12" ref={ref}>
              {/* Description */}
              <div
                className="space-y-4"
              >
                <h2 className="text-3xl font-serif text-[var(--charcoal)] mb-6">
                  About This Wing
                </h2>
                <p className="text-[var(--gray-text)] leading-relaxed text-lg">
                  {room.longDescription}
                </p>
              </div>

              {/* Room Selector - Only show if wing has multiple rooms */}
              {room.individualRooms > 1 && (
                <div
                  className="space-y-4"
                >
                  <RoomSelector
                    wingId={room.id}
                    wingName={room.shortName}
                    onSelectRoom={(individualRoom) => {
                      if (onSelectIndividualRoom) {
                        onSelectIndividualRoom(individualRoom.wingId, individualRoom.roomNumber);
                      } else {
                        setSelectedIndividualRoom(individualRoom);
                      }
                    }}
                    onShowComparison={() => setShowComparison(true)}
                  />
                  
                  {/* Comparison Modal */}
                  <RoomComparisonModal
                    wingId={room.id}
                    isOpen={showComparison}
                    onClose={() => setShowComparison(false)}
                    onSelectRoom={(room) => {
                      if (onSelectIndividualRoom) {
                        onSelectIndividualRoom(room.wingId, room.roomNumber);
                      } else {
                        setSelectedIndividualRoom(room);
                      }
                      setShowComparison(false);
                    }}
                  />
                </div>
              )}

              {/* Quick Info Grid */}
              <div
                className="grid grid-cols-2 md:grid-cols-4 gap-6"
              >
                <div className="bg-[var(--ivory)] p-6 rounded-[6px] text-center">
                  <Users className="w-8 h-8 text-[var(--gold)] mx-auto mb-3" />
                  <div className="text-2xl font-serif text-[var(--charcoal)] mb-1">
                    {room.maxOccupancy}
                  </div>
                  <div className="text-sm text-[var(--gray-text)]">Guests</div>
                </div>
                <div className="bg-[var(--ivory)] p-6 rounded-[6px] text-center">
                  <Maximize className="w-8 h-8 text-[var(--gold)] mx-auto mb-3" />
                  <div className="text-2xl font-serif text-[var(--charcoal)] mb-1">
                    {room.size}
                  </div>
                  <div className="text-sm text-[var(--gray-text)]">Size</div>
                </div>
                <div className="bg-[var(--ivory)] p-6 rounded-[6px] text-center">
                  <Eye className="w-8 h-8 text-[var(--gold)] mx-auto mb-3" />
                  <div className="text-2xl font-serif text-[var(--charcoal)] mb-1 text-sm">
                    {room.view}
                  </div>
                  <div className="text-sm text-[var(--gray-text)]">View</div>
                </div>
                <div className="bg-[var(--ivory)] p-6 rounded-[6px] text-center">
                  <Bath className="w-8 h-8 text-[var(--gold)] mx-auto mb-3" />
                  <div className="text-2xl font-serif text-[var(--charcoal)] mb-1 text-sm">
                    {room.bedConfiguration}
                  </div>
                  <div className="text-sm text-[var(--gray-text)]">Beds</div>
                </div>
              </div>

              {/* Amenities */}
              <div
                className="space-y-4"
              >
                <h2 className="text-3xl font-serif text-[var(--charcoal)] mb-6">
                  Amenities & Features
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {room.amenities.map((amenity, index) => {
                    const Icon = iconMap[amenity.icon] || Coffee;
                    return (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-4 bg-[var(--ivory)] rounded-[6px] hover:bg-[var(--gold)]/10 transition-colors"
                      >
                        <Icon className="w-5 h-5 text-[var(--gold)] flex-shrink-0" />
                        <span className="text-[var(--charcoal)]">{amenity.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Features List */}
              <div
                className="space-y-4"
              >
                <h2 className="text-3xl font-serif text-[var(--charcoal)] mb-6">
                  Room Highlights
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {room.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-[var(--gold)] rounded-full flex-shrink-0" />
                      <span className="text-[var(--gray-text)]">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column - Booking Card */}
            <div className="lg:col-span-1">
              <div
                className="sticky top-24 bg-white shadow-luxury p-8 rounded-[8px] border border-[var(--gray-medium)]"
              >
                {/* Price */}
                <div className="mb-6 pb-6 border-b border-[var(--gray-medium)]">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-4xl font-serif text-[var(--gold)]">
                      ${room.price}
                    </span>
                    <span className="text-[var(--gray-text)]">/ night</span>
                  </div>
                  <p className="text-sm text-[var(--gray-text)]">
                    Best rate guaranteed
                  </p>
                </div>

                {/* Room Info Summary */}
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--gray-text)]">Maximum Guests</span>
                    <span className="text-[var(--charcoal)] font-semibold">
                      {room.maxOccupancy} people
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--gray-text)]">Size</span>
                    <span className="text-[var(--charcoal)] font-semibold">
                      {room.size}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--gray-text)]">View</span>
                    <span className="text-[var(--charcoal)] font-semibold">
                      {room.view}
                    </span>
                  </div>
                </div>

                {/* Booking CTA */}
                <button
                  onClick={handleWhatsAppBooking}
                  className="w-full bg-[var(--gold)] text-white py-4 px-6 rounded-[10px] font-semibold hover:bg-[var(--gold)]/90 transition-all flex items-center justify-center gap-2 mb-4"
                >
                  <MessageCircle className="w-5 h-5" />
                  Book via WhatsApp
                </button>

                <p className="text-xs text-center text-[var(--gray-text)]">
                  Instant confirmation • No booking fees
                </p>

                {/* What's Included */}
                <div className="mt-6 pt-6 border-t border-[var(--gray-medium)]">
                  <h3 className="text-sm font-semibold text-[var(--charcoal)] mb-3">
                    What's Included
                  </h3>
                  <ul className="space-y-2 text-sm text-[var(--gray-text)]">
                    <li className="flex items-start gap-2">
                      <div className="w-1 h-1 bg-[var(--gold)] rounded-full mt-2 flex-shrink-0" />
                      <span>English breakfast service</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1 h-1 bg-[var(--gold)] rounded-full mt-2 flex-shrink-0" />
                      <span>Free WiFi throughout</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1 h-1 bg-[var(--gold)] rounded-full mt-2 flex-shrink-0" />
                      <span>24/7 access & support</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <div className="w-1 h-1 bg-[var(--gold)] rounded-full mt-2 flex-shrink-0" />
                      <span>Complimentary parking</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Availability Calendar */}
      <section className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-6 lg:px-12">
          <RoomAvailabilityCalendar roomId={room.id} roomName={room.shortName} />
        </div>
      </section>

      {/* Guest Reviews */}
      <section className="py-16 bg-[var(--ivory)]">
        <div className="max-w-5xl mx-auto px-6 lg:px-12">
          <RoomReviews roomId={room.id} roomName={room.shortName} />
        </div>
      </section>

      {/* Related Rooms */}
      {relatedRooms.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-12">
            <h2 className="text-3xl font-serif text-[var(--charcoal)] mb-8">
              Explore Other Wings
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {relatedRooms.map((relatedRoom, index) => (
                <div
                  key={relatedRoom.id}
                  className="opacity-0 animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'forwards' }}
                >
                  <button
                    onClick={() => onNavigateToRoom(relatedRoom.slug)}
                    className="group block w-full text-left bg-white shadow-lg hover:shadow-luxury-hover transition-luxury rounded-[8px] overflow-hidden"
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={relatedRoom.image}
                        alt={relatedRoom.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute top-4 right-4 bg-white px-3 py-1 rounded-[6px] shadow-lg">
                        <span className="text-lg font-serif text-[var(--gold)]">
                          {relatedRoom.priceDisplay}
                        </span>
                        <span className="text-xs text-[var(--gray-text)]">/night</span>
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="text-xl font-serif text-[var(--charcoal)] mb-2">
                        {relatedRoom.name}
                      </h3>
                      <p className="text-[var(--gray-text)] text-sm mb-4">
                        {relatedRoom.description}
                      </p>
                      <div className="flex items-center gap-2 text-[var(--gold)] text-sm font-semibold">
                        View Details
                        <ArrowLeft className="w-4 h-4 rotate-180 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}