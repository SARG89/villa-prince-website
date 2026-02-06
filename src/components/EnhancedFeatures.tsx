import { useInView } from '../hooks/useInView';
import { MapPin, Navigation2, Clock, Star, Coffee, ShoppingBag, Landmark, Trees, Utensils, Building, PlaneTakeoff, Gem, Croissant, Palette, Package, MessageCircle, Phone } from 'lucide-react';
import { useState } from 'react';

interface Attraction {
  name: string;
  category: string;
  distance: string;
  duration: string;
  rating: number;
  description: string;
  icon: any;
}

export function EnhancedFeatures() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const keyLandmarks = [
    {
      icon: PlaneTakeoff,
      name: 'Harare International Airport',
      distance: '15 km',
      time: '20 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
    {
      icon: Building,
      name: 'City Center',
      distance: '5 km',
      time: '10 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
    {
      icon: Gem,
      name: 'Sam Levy\'s Village',
      distance: '3 km',
      time: '7 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
    {
      icon: Croissant,
      name: 'Avondale Shopping Center',
      distance: '2 km',
      time: '5 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
    {
      icon: Palette,
      name: 'National Gallery',
      distance: '6 km',
      time: '12 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
    {
      icon: MapPin,
      name: 'Borrowdale Village',
      distance: '4 km',
      time: '8 min drive',
      color: 'text-[var(--gold)]',
      bg: 'bg-[var(--beige)]',
    },
  ];

  const attractions: Attraction[] = [
    {
      name: 'Harare Gardens',
      category: 'nature',
      distance: '3.2 km',
      duration: '8 min drive',
      rating: 4.5,
      description: 'Beautiful botanical gardens in the heart of Harare, perfect for morning walks',
      icon: Trees,
    },
    {
      name: 'National Gallery of Zimbabwe',
      category: 'culture',
      distance: '4.1 km',
      duration: '12 min drive',
      rating: 4.7,
      description: 'Premier art gallery showcasing Zimbabwean and African contemporary art',
      icon: Landmark,
    },
    {
      name: 'Sam Levy\'s Village',
      category: 'shopping',
      distance: '5.8 km',
      duration: '15 min drive',
      rating: 4.6,
      description: 'Upscale shopping mall with boutiques, restaurants, and entertainment',
      icon: ShoppingBag,
    },
    {
      name: 'Borrowdale Village',
      category: 'shopping',
      distance: '7.2 km',
      duration: '18 min drive',
      rating: 4.5,
      description: 'Modern shopping center with supermarkets, cafes, and retail stores',
      icon: Building,
    },
    {
      name: 'Cafe Nush',
      category: 'dining',
      distance: '4.5 km',
      duration: '13 min drive',
      rating: 4.8,
      description: 'Popular cafe known for excellent coffee and fresh pastries',
      icon: Coffee,
    },
    {
      name: 'Amanzi Restaurant',
      category: 'dining',
      distance: '6.3 km',
      duration: '16 min drive',
      rating: 4.7,
      description: 'Fine dining experience with contemporary Zimbabwean cuisine',
      icon: Utensils,
    },
    {
      name: 'National Heroes Acre',
      category: 'culture',
      distance: '8.5 km',
      duration: '20 min drive',
      rating: 4.4,
      description: 'National monument and burial ground honoring Zimbabwe\'s heroes',
      icon: Landmark,
    },
    {
      name: 'Mukuvisi Woodlands',
      category: 'nature',
      distance: '9.1 km',
      duration: '22 min drive',
      rating: 4.6,
      description: 'Urban nature reserve with walking trails and wildlife viewing',
      icon: Trees,
    },
  ];

  const categories = [
    { id: 'all', label: 'All Attractions', icon: MapPin },
    { id: 'dining', label: 'Dining', icon: Utensils },
    { id: 'shopping', label: 'Shopping', icon: ShoppingBag },
    { id: 'culture', label: 'Culture', icon: Landmark },
    { id: 'nature', label: 'Nature', icon: Trees },
  ];

  const filteredAttractions = selectedCategory === 'all'
    ? attractions
    : attractions.filter(a => a.category === selectedCategory);

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          ref={ref}
          className="text-center mb-16"
        >
          <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
            Location & Attractions
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-4">
            Perfectly Located in Harare
          </h2>
          <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
            Strategically positioned for easy access to Harare's key landmarks and attractions
          </p>
        </div>

        {/* Key Landmarks */}
        <div className="mb-16">
          <h3 className="text-2xl font-serif text-[var(--charcoal)] mb-8 text-center">Key Landmarks & Distance</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {keyLandmarks.map((landmark, index) => {
              const Icon = landmark.icon;
              return (
                <div
                  key={landmark.name}
                  className="bg-white p-5 rounded-[6px] border border-[var(--gray-medium)] hover:border-[var(--gold)] hover:shadow-luxury transition-all"
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 ${landmark.bg} rounded-[6px] flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-6 h-6 ${landmark.color}`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-[var(--charcoal)] mb-1">{landmark.name}</h4>
                      <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                        <span>{landmark.distance}</span>
                        <span>•</span>
                        <span className={landmark.color}>{landmark.time}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Nearby Attractions */}
        <div>
          <div className="text-center mb-8">
            <h3 className="text-2xl font-serif text-[var(--charcoal)] mb-3">
              Nearby <span className="text-[var(--gold)]">Attractions</span>
            </h3>
            <p className="text-[var(--gray-text)] max-w-2xl mx-auto mb-6">
              Discover the best of Harare, all within easy reach from Villa Prince
            </p>

            {/* Category Filters */}
            <div className="flex flex-wrap justify-center gap-3">
              {categories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-2 rounded-full font-medium transition-all duration-300 flex items-center gap-2 ${
                      selectedCategory === cat.id
                        ? 'bg-[var(--gold)] text-white shadow-md'
                        : 'bg-[var(--ivory)] text-[var(--charcoal)] hover:bg-[var(--gold)]/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Attractions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {filteredAttractions.map((attraction, index) => {
              const Icon = attraction.icon;
              return (
                <div
                  key={attraction.name}
                  className="bg-white border border-[var(--gold)]/20 p-6 shadow-md hover:shadow-luxury transition-all duration-300 rounded-[8px] group"
                >
                  {/* Icon & Category */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-[var(--gold)]/10 to-[var(--gold)]/5 rounded-full flex items-center justify-center group-hover:from-[var(--gold)]/20 group-hover:to-[var(--gold)]/10 transition-colors">
                      <Icon className="w-6 h-6 text-[var(--gold)]" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-[var(--gold)] fill-[var(--gold)]" />
                      <span className="text-sm font-semibold text-[var(--charcoal)]">
                        {attraction.rating}
                      </span>
                    </div>
                  </div>

                  {/* Name & Description */}
                  <h3 className="font-serif text-xl text-[var(--charcoal)] mb-2">
                    {attraction.name}
                  </h3>
                  <p className="text-sm text-[var(--gray-text)] mb-4">
                    {attraction.description}
                  </p>

                  {/* Distance & Duration */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-[var(--charcoal)]">
                      <Navigation2 className="w-4 h-4 text-[var(--gold)]" />
                      <span className="font-medium">{attraction.distance}</span>
                      <span className="text-[var(--gray-text)]">from Villa Prince</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-[var(--charcoal)]">
                      <Clock className="w-4 h-4 text-[var(--gold)]" />
                      <span className="font-medium">{attraction.duration}</span>
                    </div>
                  </div>

                  {/* Get Directions Button */}
                  <button
                    onClick={() => {
                      // Open Google Maps search for this attraction in Harare
                      const searchQuery = encodeURIComponent(`${attraction.name}, Harare, Zimbabwe`);
                      window.open(`https://www.google.com/maps/search/?api=1&query=${searchQuery}`, '_blank');
                    }}
                    className="mt-4 w-full px-4 py-2 bg-[var(--ivory)] hover:bg-[var(--gold)] hover:text-white text-[var(--charcoal)] font-medium rounded-full transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    <MapPin className="w-4 h-4" />
                    Get Directions
                  </button>
                </div>
              );
            })}

            {/* Help Card - Fills empty space and provides value */}
            <div
              className="bg-gradient-to-br from-[var(--emerald)] to-[var(--emerald)]/90 p-6 shadow-md rounded-[8px] text-white flex flex-col justify-between border border-[var(--gold)]"
            >
              <div>
                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center mb-4">
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-serif text-xl mb-3">
                  Need Help Planning Your Visit?
                </h3>
                <p className="text-white/90 text-sm mb-4">
                  Our concierge team can help you discover the best of Harare, arrange transportation, and book attractions.
                </p>
              </div>
              <div className="space-y-3">
                <a 
                  href="https://wa.me/263787718449?text=Hello%2C%20I%20need%20help%20planning%20my%20visit%20to%20Harare" 
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full px-4 py-2.5 bg-[#25D366] hover:bg-[#20BA5A] text-white font-medium rounded-full transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Concierge
                </a>
                <a 
                  href="tel:+263787718449"
                  className="w-full px-4 py-2.5 bg-white/20 hover:bg-white/30 text-white font-medium rounded-full transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  Call Us Now
                </a>
              </div>
            </div>
          </div>

          {/* Special Packages Banner */}
          <div
            className="bg-gradient-to-r from-[var(--teal)] to-[var(--teal-dark)] p-8 text-center text-white rounded-[8px]"
          >
            <Package className="w-12 h-12 mx-auto mb-4 text-[var(--gold)]" />
            <h3 className="text-2xl font-serif mb-2">Special Packages & Offers</h3>
            <p className="text-white/90 max-w-2xl mx-auto mb-6">
              Discover our curated packages designed for business travelers, families, and extended stays. 
              Enjoy exclusive benefits, complimentary amenities, and special rates when you book directly with us.
            </p>
            <a 
              href="#packages"
              className="px-6 py-3 bg-[var(--gold)] hover:bg-[var(--gold-dark)] text-white font-semibold transition-all duration-300 rounded-[10px] inline-flex items-center gap-2"
            >
              <Package className="w-5 h-5" />
              View All Packages
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}