import { useInView } from '../hooks/useInView';
import { Wifi, Coffee, TvMinimal, Wind, ArrowRight } from 'lucide-react';
import { PriceCalculator } from './PriceCalculator';
import { rooms } from '../utils/roomsData';

export function RoomsShowcase() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const handleRoomClick = (slug: string) => {
    window.location.hash = `/rooms/${slug}`;
  };

  return (
    <section id="rooms" className="py-24 bg-gradient-to-b from-white to-[var(--ivory)]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          ref={ref}
          className="text-center mb-16"
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? 'translateY(0)' : 'translateY(30px)',
            transition: 'opacity 0.8s, transform 0.8s'
          }}
        >
          <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
            Accommodations
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-6">
            Our Four Wings
          </h2>
          <div className="w-20 h-1 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent mx-auto mb-6" />
          <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
            Each wing carries the unique personality and charm of the daughter it's named after
          </p>
        </div>

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {rooms.map((room, index) => (
            <div
              key={room.name}
              className="group bg-white shadow-luxury hover:shadow-luxury-hover transition-all duration-500 overflow-hidden rounded-[8px] border border-[var(--gold)] hover:-translate-y-2"
              style={{
                opacity: inView ? 1 : 0,
                transform: inView ? 'translateY(0)' : 'translateY(30px)',
                transition: `opacity 0.8s ${index * 0.1}s, transform 0.8s ${index * 0.1}s`
              }}
            >
              <button onClick={() => handleRoomClick(room.slug)} className="w-full text-left">
                {/* Image */}
                <div className="relative h-72 overflow-hidden">
                  <img
                    src={room.image}
                    alt={room.name}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-600 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Price Badge */}
                  <div className="absolute top-6 right-6 bg-white px-4 py-2 shadow-lg rounded-[6px]">
                    <div className="text-2xl font-serif text-[var(--gold)]">{room.priceDisplay}</div>
                    <div className="text-xs text-[var(--gray-text)]">per night</div>
                  </div>
                </div>

                {/* Content */}
                <div className="p-8">
                  <h3 className="text-2xl font-serif text-[var(--charcoal)] mb-3">
                    {room.name}
                  </h3>
                  <p className="text-[var(--gray-text)] mb-6 leading-relaxed">
                    {room.description}
                  </p>

                  {/* Features */}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {room.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                        <div className="w-1 h-1 bg-[var(--gold)] rounded-full" />
                        {feature}
                      </div>
                    ))}
                  </div>

                  {/* Amenities Icons */}
                  <div className="flex items-center gap-4 text-[var(--gray-text)] mb-6 pb-6 border-b border-[var(--gray-medium)]">
                    <Wifi className="w-5 h-5" />
                    <Coffee className="w-5 h-5" />
                    <TvMinimal className="w-5 h-5" />
                    <Wind className="w-5 h-5" />
                  </div>

                  {/* CTA */}
                  <div className="flex items-center gap-2 text-[var(--gold)] font-semibold group-hover:gap-4 transition-all">
                    View Details
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>

        {/* Compare CTA */}
        <div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center mt-12 space-y-4"
        >
          <a
            href="#/compare"
            className="inline-block px-10 py-4 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] hover:from-[#12393A] hover:to-[#0E2F2B] text-white font-semibold transition-all duration-300 rounded-[10px] shadow-lg border border-[#C9A45C]/30 mr-4"
          >
            Compare All Wings
          </a>
          <a
            href="#contact"
            className="inline-block px-10 py-4 border-2 border-[#C9A45C] text-[#0A2420] font-semibold hover:bg-gradient-to-r hover:from-[#0E2F2B] hover:to-[#0A2420] hover:text-white transition-all duration-300 rounded-[10px]"
          >
            Contact Us for Availability
          </a>
        </div>
      </div>
    </section>
  );
}