// Removed motion to fix CSP issue
import { useInView } from '../hooks/useInView';
import { BlogPreview } from './BlogPreview';
import { ReviewAggregator } from './ReviewAggregator';
import { useState } from 'react';
import { BookOpen, Star } from 'lucide-react';

export function ContentHub() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const [activeTab, setActiveTab] = useState<'blog' | 'reviews'>('reviews');

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          ref={ref}
          className="text-center mb-16"
        >
          <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
            Guest Stories & Local Insights
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-4">
            What Guests Are Saying
          </h2>
          <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
            Real reviews from verified guests and helpful travel guides for your Harare adventure
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex justify-center gap-4 mb-12">
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-8 py-3 rounded-[10px] font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'reviews'
                ? 'bg-[var(--gold)] text-white shadow-lg'
                : 'bg-white text-[var(--charcoal)] border border-[var(--gray-medium)] hover:border-[var(--gold)]'
            }`}
          >
            <Star className="w-5 h-5" />
            Guest Reviews
          </button>
          <button
            onClick={() => setActiveTab('blog')}
            className={`px-8 py-3 rounded-[10px] font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'blog'
                ? 'bg-[var(--gold)] text-white shadow-lg'
                : 'bg-white text-[var(--charcoal)] border border-[var(--gray-medium)] hover:border-[var(--gold)]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            Travel Blog
          </button>
        </div>

        {/* Content */}
        <div key={activeTab} className="transition-opacity duration-500">
          {activeTab === 'reviews' ? <ReviewAggregator /> : <BlogPreview />}
        </div>
      </div>
    </section>
  );
}
