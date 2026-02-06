// Removed motion to fix CSP issue
import { useInView } from '../hooks/useInView';
import { PriceCalculator } from './PriceCalculator';

interface PricingSectionProps {
  onBookNow?: (data: { 
    nights: number; 
    guests: number;
    addOns: {
      breakfast: boolean;
      shuttle: boolean;
      bbq: boolean;
      laundry: boolean;
      grocery: boolean;
    };
  }) => void;
}

export function PricingSection({ onBookNow }: PricingSectionProps) {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section className="py-24 bg-gradient-to-br from-white to-[var(--beige)]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left - Content */}
          <div ref={ref}>
            <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
              Transparent Pricing
            </span>
            <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-6 leading-tight">
              Calculate Your Stay
            </h2>
            <div className="w-16 h-1 bg-gradient-to-r from-[var(--gold)] to-transparent mb-8" />
            <div className="space-y-4 text-[var(--gray-text)] leading-relaxed">
              <p>
                At Villa Prince, we believe in complete transparency. Use our pricing calculator 
                to see exactly what your individual room will cost, with no hidden fees or surprises.
              </p>
              <p className="text-sm font-semibold text-[var(--charcoal)]">
                Individual Room Rates per Night:
              </p>
              <div className="space-y-3 mt-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-[var(--gold)] rounded-full" />
                  <span className="text-[var(--charcoal)] font-semibold">Nancy Wing Rooms: Starting from $32/night</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-[var(--gold)] rounded-full" />
                  <span className="text-[var(--charcoal)] font-semibold">Natalie Wing Rooms: Starting from $34/night</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-[var(--gold)] rounded-full" />
                  <span className="text-[var(--charcoal)] font-semibold">Nicole Wing Rooms: Starting from $36/night</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-[var(--gold)] rounded-full" />
                  <span className="text-[var(--charcoal)] font-semibold">Noreen Wing Rooms: Starting from $45/night</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right - Calculator */}
          <div>
            <PriceCalculator onBookNow={onBookNow} />
          </div>
        </div>
      </div>
    </section>
  );
}