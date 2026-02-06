import { useInView } from '../hooks/useInView';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export function LocationContact() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  return (
    <section id="contact" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          ref={ref}
          className="text-center mb-16"
        >
          <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
            Location & Contact
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-4">
            Find Us in Harare
          </h2>
          <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
            Located in the heart of Zimbabwe's capital city
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Map */}
          <div
            className="h-[500px] bg-[var(--gray-light)] shadow-luxury relative overflow-hidden rounded-[5px]"
          >
            {/* Google Maps Embed */}
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3798.4449872843694!2d31.0473595!3d-17.8252!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x1931a4f3c8f8f8f8%3A0xe64ac1ceecad0f4b!2sVilla%20Prince!5e0!3m2!1sen!2szw!4v1642589867412!5m2!1sen!2szw"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Villa Prince Location Map"
              className="rounded-[5px]"
            />
          </div>

          {/* Contact Info */}
          <div
            className="space-y-8"
          >
            {/* Address */}
            <div className="flex gap-4">
              <div className="w-12 h-12 border border-[var(--gold)] flex items-center justify-center flex-shrink-0 rounded-[6px]">
                <MapPin className="w-6 h-6 text-[var(--gold)]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--charcoal)] mb-2">Address</h3>
                <p className="text-[var(--gray-text)] leading-relaxed">
                  Villa Prince<br />
                  Harare, Zimbabwe<br />
                  Southern Africa
                </p>
              </div>
            </div>

            {/* Phone */}
            <div className="flex gap-4">
              <div className="w-12 h-12 border border-[var(--gold)] flex items-center justify-center flex-shrink-0 rounded-[6px]">
                <Phone className="w-6 h-6 text-[var(--gold)]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--charcoal)] mb-2">Phone</h3>
                <a
                  href="tel:+263787718449"
                  className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors block"
                >
                  +263 78 771 8449
                </a>
              </div>
            </div>

            {/* Email */}
            <div className="flex gap-4">
              <div className="w-12 h-12 border border-[var(--gold)] flex items-center justify-center flex-shrink-0 rounded-[6px]">
                <Mail className="w-6 h-6 text-[var(--gold)]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--charcoal)] mb-2">Email</h3>
                <a
                  href="mailto:reservations@villaprince.com"
                  className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors block break-all"
                >
                  reservations@villaprince.com
                </a>
                <a
                  href="mailto:concierge@villaprince.com"
                  className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors block break-all"
                >
                  concierge@villaprince.com
                </a>
              </div>
            </div>

            {/* Hours */}
            <div className="flex gap-4">
              <div className="w-12 h-12 border border-[var(--gold)] flex items-center justify-center flex-shrink-0 rounded-[6px]">
                <Clock className="w-6 h-6 text-[var(--gold)]" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-[var(--charcoal)] mb-2">Reception Hours</h3>
                <p className="text-[var(--gray-text)]">
                  24/7 Front Desk Service<br />
                  Concierge: 6:00 AM - 12:00 AM
                </p>
              </div>
            </div>

            {/* CTA */}
            <div className="pt-8">
              <button className="w-full px-8 py-4 bg-[var(--gold)] hover:bg-[var(--gold-dark)] text-white font-semibold transition-all duration-300 rounded-[10px]">
                Send a Message
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}