import { useInView } from '../hooks/useInView';
import { Coffee, Clock, MapPin } from 'lucide-react';

interface DiningExperienceProps {
  onBookNow?: () => void;
}

export function DiningExperience({ onBookNow }: DiningExperienceProps) {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section id="dining" className="py-24 bg-gradient-to-b from-[var(--beige)] to-white relative overflow-hidden">
      {/* Parallax background decoration */}
      <div
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&h=800&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 0,
          opacity: 0.05,
        }}
      />
      
      <div className="max-w-7xl mx-auto px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left - Content */}
          <div
            ref={ref}
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? 'translateX(0)' : 'translateX(-30px)',
              transition: 'opacity 0.8s, transform 0.8s'
            }}
          >
            <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
              Breakfast & Dining
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-6 leading-tight">
              Start Your Day Right
            </h2>
            <p className="text-[var(--gray-text)] leading-relaxed mb-8">
              Wake up to a delicious Full English or Irish breakfast, lovingly prepared 
              to fuel your Harare adventures. Our breakfast features hearty portions of eggs, 
              sausages, bacon, beans, and toast, alongside fresh seasonal fruits.
            </p>

            {/* Details */}
            <div className="space-y-4 mb-8">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 flex items-center justify-center border border-[var(--gold)] rounded-[6px]">
                  <Clock className="w-5 h-5 text-[var(--gold)]" />
                </div>
                <div>
                  <div className="font-semibold text-[var(--charcoal)]">Breakfast Hours</div>
                  <div className="text-sm text-[var(--gray-text)]">7:00 AM - 10:00 AM Daily</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 flex items-center justify-center border border-[var(--gold)] rounded-[6px]">
                  <MapPin className="w-5 h-5 text-[var(--gold)]" />
                </div>
                <div>
                  <div className="font-semibold text-[var(--charcoal)]">Location</div>
                  <div className="text-sm text-[var(--gray-text)]">Main Dining Room</div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 flex items-center justify-center border border-[var(--gold)] rounded-[6px]">
                  <Coffee className="w-5 h-5 text-[var(--gold)]" />
                </div>
                <div>
                  <div className="font-semibold text-[var(--charcoal)]">Shared Kitchen</div>
                  <div className="text-sm text-[var(--gray-text)]">Fully equipped for self-catering</div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => onBookNow && onBookNow()}
              className="px-8 py-3 bg-[var(--gold)] hover:bg-[var(--gold-dark)] text-white font-semibold transition-all duration-300 rounded-[10px]"
            >
              Add Breakfast to Booking
            </button>
          </div>

          {/* Right - Image */}
          <div
            style={{
              opacity: inView ? 1 : 0,
              transform: inView ? 'translateX(0)' : 'translateX(30px)',
              transition: 'opacity 0.8s 0.2s, transform 0.8s 0.2s'
            }}
            className="relative"
          >
            <div className="relative h-[500px] shadow-luxury overflow-hidden rounded-[5px]">
              <img
                src="https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=800&h=600&fit=crop"
                alt="Breakfast Service"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>

            {/* Secondary images */}
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div className="h-40 shadow-luxury overflow-hidden rounded-[5px]">
                <img
                  src="https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=400&h=300&fit=crop"
                  alt="Fresh fruits"
                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                />
              </div>
              <div className="h-40 shadow-luxury overflow-hidden rounded-[5px]">
                <img
                  src="https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=300&fit=crop"
                  alt="Coffee service"
                  className="w-full h-full object-cover hover:scale-110 transition-transform duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}