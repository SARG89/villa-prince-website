// Removed motion to fix CSP issue
import { Star, ThumbsUp, ExternalLink, Award } from 'lucide-react';
import googleLogo from 'figma:asset/1520cb97ebc97cda5694fabad478e857789d84d0.png';
import tripadvisorLogo from 'figma:asset/88650277fb9290f5a16ad9c89d45165960edebf4.png';
import bookingLogo from 'figma:asset/a9f125da89c8b5da2af360f72b0c5a5299d78b40.png';

export function ReviewAggregator() {
  const platforms = [
    {
      name: 'Google',
      rating: 4.8,
      reviews: 127,
      logo: googleLogo,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      name: 'TripAdvisor',
      rating: 4.7,
      reviews: 89,
      logo: tripadvisorLogo,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      name: 'Booking.com',
      rating: 9.2,
      reviews: 156,
      logo: bookingLogo,
      color: 'text-blue-700',
      bgColor: 'bg-blue-100',
      outOf: 10,
    },
  ];

  const recentReviews = [
    {
      platform: 'Google',
      author: 'Sarah M.',
      date: '2 days ago',
      rating: 5,
      text: 'Absolutely wonderful stay! The family hospitality was incredible, and the Nancy Wing was spotlessly clean. Breakfast was delicious every morning.',
      helpful: 12,
    },
    {
      platform: 'TripAdvisor',
      author: 'Michael R.',
      date: '1 week ago',
      rating: 5,
      text: 'Perfect location for business travel. The Nicole Wing had everything I needed, and the WiFi was excellent. Jean and Hazel were so accommodating!',
      helpful: 8,
    },
    {
      platform: 'Booking.com',
      author: 'Emma T.',
      date: '2 weeks ago',
      rating: 5,
      text: 'Stayed in the Noreen Wing for our honeymoon. The bohemian decor was stunning, and the privacy was perfect. Highly recommend!',
      helpful: 15,
    },
  ];

  const averageRating = platforms.reduce((sum, p) => {
    const normalized = p.outOf === 10 ? p.rating / 2 : p.rating;
    return sum + normalized;
  }, 0) / platforms.length;

  const totalReviews = platforms.reduce((sum, p) => sum + p.reviews, 0);

  return (
    <div className="space-y-8">
      {/* Overall Stats */}
      <div className="bg-gradient-to-br from-[var(--emerald)] to-[var(--emerald-dark)] p-8 rounded-[6px] shadow-luxury text-white">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <div className="flex items-center gap-3 mb-3 justify-center md:justify-start">
              <Award className="w-10 h-10 text-[var(--gold)]" />
              <h3 className="text-3xl font-serif">Excellent Reviews</h3>
            </div>
            <p className="text-white/90">Trusted by hundreds of satisfied guests</p>
          </div>
          <div className="flex items-center gap-8">
            <div className="text-center">
              <div className="text-5xl font-serif text-[var(--gold)] mb-1">
                {averageRating.toFixed(1)}
              </div>
              <div className="flex gap-1 mb-2 justify-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-5 h-5 ${
                      i < Math.round(averageRating) ? 'text-[var(--gold)] fill-[var(--gold)]' : 'text-white/30'
                    }`}
                  />
                ))}
              </div>
              <div className="text-sm text-white/80">Average Rating</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-serif text-[var(--gold)] mb-1">{totalReviews}</div>
              <div className="text-sm text-white/80">Total Reviews</div>
            </div>
          </div>
        </div>
      </div>

      {/* Platform Ratings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {platforms.map((platform, index) => (
          <a
            key={platform.name}
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white p-6 rounded-[6px] border border-[var(--gray-medium)] hover:border-[var(--gold)] hover:shadow-luxury hover:-translate-y-1 transition-all group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 flex items-center justify-center">
                  <img 
                    src={platform.logo} 
                    alt={platform.name} 
                    className={`object-contain ${platform.name === 'TripAdvisor' ? 'w-10 h-10' : 'w-12 h-12'}`} 
                  />
                </div>
                <div>
                  <h4 className="font-semibold text-[var(--charcoal)]">{platform.name}</h4>
                  <p className="text-xs text-[var(--gray-text)]">{platform.reviews} reviews</p>
                </div>
              </div>
              <ExternalLink className="w-5 h-5 text-[var(--gray-text)] group-hover:text-[var(--gold)] transition-colors" />
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className={`text-3xl font-serif ${platform.color}`}>
                {platform.rating}
              </span>
              {platform.outOf && <span className="text-[var(--gray-text)]">/ {platform.outOf}</span>}
            </div>

            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.round(platform.outOf === 10 ? platform.rating / 2 : platform.rating)
                      ? platform.color + ' fill-current'
                      : 'text-[var(--gray-medium)]'
                  }`}
                />
              ))}
            </div>
          </a>
        ))}
      </div>

      {/* Recent Reviews */}
      <div>
        <h3 className="text-2xl font-serif text-[var(--charcoal)] mb-6">Recent Guest Reviews</h3>
        <div className="space-y-4">
          {recentReviews.map((review, index) => (
            <div
              key={index}
              className="bg-white p-6 rounded-[6px] border border-[var(--gray-medium)] hover:border-[var(--gold)] transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-semibold text-[var(--charcoal)]">{review.author}</span>
                    <span className="text-sm text-[var(--gray-text)]">•</span>
                    <span className="text-sm text-[var(--gray-text)]">{review.date}</span>
                    <span className="text-xs bg-[var(--beige)] text-[var(--charcoal)] px-2 py-1 rounded">
                      {review.platform}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating ? 'text-[var(--gold)] fill-[var(--gold)]' : 'text-[var(--gray-medium)]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-[var(--gray-text)] leading-relaxed mb-3">{review.text}</p>
              <div className="flex items-center gap-2 text-sm text-[var(--gray-text)]">
                <ThumbsUp className="w-4 h-4" />
                <span>{review.helpful} people found this helpful</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="text-center">
        <button className="px-8 py-3 bg-[var(--gold)] hover:bg-[var(--gold-dark)] text-white font-semibold transition-all duration-300 rounded-[10px] inline-flex items-center gap-2">
          <Star className="w-5 h-5" />
          Read All Reviews
        </button>
      </div>
    </div>
  );
}
