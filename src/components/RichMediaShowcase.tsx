// Removed motion to fix CSP issue
import { useInView } from '../hooks/useInView';
import { Virtual360Tours } from './Virtual360Tours';
import { InstagramFeed } from './InstagramFeed';
import { useState } from 'react';
import { Camera, Facebook as FacebookIcon } from 'lucide-react';

export function RichMediaShowcase() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const [activeTab, setActiveTab] = useState<'gallery' | 'facebook'>('gallery');

  return (
    <section className="py-24 bg-gradient-to-b from-white to-[var(--beige)]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        {/* Header */}
        <div
          ref={ref}
          className="text-center mb-16"
        >
          <span className="text-[var(--gold)] text-sm uppercase tracking-widest font-semibold">
            Explore Villa Prince
          </span>
          <h2 className="text-4xl md:text-5xl font-serif text-[var(--charcoal)] mt-4 mb-4">
            See It for Yourself
          </h2>
          <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
            Browse our gallery and see live updates from our Facebook page
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap justify-center gap-4 mb-12">
          <button
            onClick={() => setActiveTab('gallery')}
            className={`px-6 py-3 rounded-[10px] font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'gallery'
                ? 'bg-[var(--gold)] text-white shadow-lg'
                : 'bg-white text-[var(--charcoal)] border border-[var(--gray-medium)] hover:border-[var(--gold)]'
            }`}
          >
            <Camera className="w-5 h-5" />
            Gallery
          </button>
          <button
            onClick={() => setActiveTab('facebook')}
            className={`px-6 py-3 rounded-[10px] font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'facebook'
                ? 'bg-[var(--gold)] text-white shadow-lg'
                : 'bg-white text-[var(--charcoal)] border border-[var(--gray-medium)] hover:border-[var(--gold)]'
            }`}
          >
            <FacebookIcon className="w-5 h-5" />
            Facebook Feed
          </button>
        </div>

        {/* Content */}
        <div key={activeTab} className="transition-opacity duration-500">
          {activeTab === 'gallery' && <Virtual360Tours />}
          {activeTab === 'facebook' && <InstagramFeed />}
        </div>
      </div>
    </section>
  );
}
