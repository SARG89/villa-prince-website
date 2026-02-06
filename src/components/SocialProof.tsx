// Removed motion to fix CSP issue
import { Star, Quote } from 'lucide-react';

export function SocialProof() {
  return (
    <section className="py-12 bg-gradient-to-br from-[var(--ivory)] to-white border-y border-[var(--gold)]/20">
      <div className="max-w-4xl mx-auto px-6 lg:px-12">
        <div
          className="relative bg-white p-8 md:p-10 rounded-[8px] shadow-luxury border border-[var(--gold)]/10"
        >
          {/* Quote Icon */}
          <div className="absolute -top-5 left-8">
            <div className="w-10 h-10 bg-[var(--gold)] rounded-full flex items-center justify-center">
              <Quote className="w-5 h-5 text-white" />
            </div>
          </div>

          {/* Stars */}
          <div className="flex items-center gap-1 mb-4">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} className="w-5 h-5 text-[var(--gold)] fill-[var(--gold)]" />
            ))}
          </div>

          {/* Review Text */}
          <p className="text-lg text-[var(--charcoal)] leading-relaxed mb-6 italic">
            "Villa Prince exceeded all our expectations! The rooms are beautifully maintained, the staff is incredibly welcoming, and the breakfast was delicious. The location is perfect for exploring Harare. We felt right at home and can't wait to return!"
          </p>

          {/* Reviewer Info */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[var(--gold)]/20 to-[var(--gold)]/10 rounded-full flex items-center justify-center">
              <span className="text-[var(--gold)] font-serif text-xl font-semibold">S</span>
            </div>
            <div>
              <div className="font-semibold text-[var(--charcoal)]">Sarah & Michael Johnson</div>
              <div className="text-sm text-[var(--gray-text)]">South Africa • Stayed in Nancy Wing</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
