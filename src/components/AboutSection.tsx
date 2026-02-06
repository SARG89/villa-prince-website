import { useInView } from '../hooks/useInView';
import { Award, Heart, Users } from 'lucide-react';
import aboutImage from 'figma:asset/7f981e96b234f95f8e83877f853adc55edcce34b.png';

export function AboutSection() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section id="about" className="py-24 bg-white relative">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 w-1/3 h-full bg-[var(--beige)] opacity-30 -z-0" />
      
      <div className="max-w-7xl mx-auto px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left - Image */}
          <div
            ref={ref}
            className="relative"
          >
            <div className="relative h-[500px] overflow-hidden shadow-luxury rounded-[5px]">
              <img
                src={aboutImage}
                alt="Villa Prince"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
            {/* Floating stats card */}
            <div
              className="absolute -bottom-8 -right-8 bg-white shadow-luxury p-8 rounded-[6px]"
            >
              <div className="text-5xl font-serif text-[var(--gold)] mb-2">15+</div>
              <div className="text-sm text-[var(--gray-text)] uppercase tracking-wider">Years of Excellence</div>
            </div>
          </div>

          {/* Right - Content */}
          <div
            initial={{ opacity: 0, x: 30 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <div className="mb-4">
              <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
                About Us
              </span>
            </div>
            <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mb-6 leading-tight">
              A Family Legacy of Hospitality
            </h2>
            <div className="w-16 h-1 bg-gradient-to-r from-[var(--gold)] to-transparent mb-8" />
            <div className="space-y-4 text-[var(--gray-text)] leading-relaxed mb-8">
              <p>
                <span className="font-semibold text-[var(--charcoal)]">Villa Prince</span> is a family-based business 
                named after our beloved son, Prince. Our bed & breakfast features four unique wings, each named after 
                our four daughters: <span className="text-[var(--gold)]">Nancy, Nicole, Natalie, and Noreen</span>.
              </p>
              <p>
                Each wing carries the unique personality and charm of the daughter it's named after, 
                creating distinct experiences while maintaining our commitment to comfort and hospitality.
              </p>
              <p>
                We've specifically renovated our property to accommodate guests on holiday or business, 
                believing in first-class "home away from home" service.
              </p>
            </div>

            {/* Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <Heart className="w-8 h-8 text-[var(--gold)]" />
                </div>
                <h4 className="font-semibold text-[var(--charcoal)] mb-1">Family-Owned</h4>
                <p className="text-sm text-[var(--gray-text)]">Genuine care</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <Award className="w-8 h-8 text-[var(--gold)]" />
                </div>
                <h4 className="font-semibold text-[var(--charcoal)] mb-1">Excellence</h4>
                <p className="text-sm text-[var(--gray-text)]">Premium service</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                  <Users className="w-8 h-8 text-[var(--gold)]" />
                </div>
                <h4 className="font-semibold text-[var(--charcoal)] mb-1">Dedicated Staff</h4>
                <p className="text-sm text-[var(--gray-text)]">Jean & Hazel</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}