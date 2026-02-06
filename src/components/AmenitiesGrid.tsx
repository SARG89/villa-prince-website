import { useInView } from '../hooks/useInView';
import { Wifi, Car, Coffee, Utensils, Home, Sparkles, Flame, Trees } from 'lucide-react';

export function AmenitiesGrid() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const amenities = [
    {
      icon: Wifi,
      title: 'Free WiFi',
      description: 'High-speed internet throughout the property',
    },
    {
      icon: Car,
      title: 'Free Parking',
      description: 'Secure on-site parking at no extra cost',
    },
    {
      icon: Utensils,
      title: 'Full Breakfast',
      description: 'Delicious English/Irish breakfast daily',
    },
    {
      icon: Flame,
      title: 'BBQ Facilities',
      description: 'Outdoor barbecue area for gatherings',
    },
    {
      icon: Trees,
      title: 'Garden',
      description: 'Peaceful garden space for relaxation',
    },
    {
      icon: Home,
      title: 'Family Rooms',
      description: 'Spacious accommodations for families',
    },
    {
      icon: Coffee,
      title: 'Shared Kitchen',
      description: 'Fully equipped kitchen facilities',
    },
    {
      icon: Sparkles,
      title: 'Housekeeping',
      description: 'Professional cleaning services',
    },
  ];

  return (
    <section id="amenities" className="py-24 bg-white">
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
            Amenities
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-6">
            Luxury Amenities
          </h2>
          <div className="w-20 h-1 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent mx-auto" />
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {amenities.map((amenity, index) => {
            const Icon = amenity.icon;
            return (
              <div
                key={amenity.title}
                className="text-center group"
                style={{
                  opacity: inView ? 1 : 0,
                  transform: inView ? 'translateY(0)' : 'translateY(30px)',
                  transition: `opacity 0.8s, transform 0.8s ${index * 0.1}s`
                }}
              >
                <div className="w-16 h-16 mx-auto mb-4 flex items-center justify-center border border-[var(--gold)] group-hover:bg-[var(--gold)] transition-all duration-300 rounded-[6px]">
                  <Icon className="w-8 h-8 text-[var(--gold)] group-hover:text-white transition-colors duration-300" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--charcoal)] mb-2">
                  {amenity.title}
                </h3>
                <p className="text-sm text-[var(--gray-text)] leading-relaxed">
                  {amenity.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}