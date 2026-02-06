// Removed motion to fix CSP issue
import { Facebook, ThumbsUp, MessageCircle } from 'lucide-react';
import { useState } from 'react';

export function InstagramFeed() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const posts = [
    {
      image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=600&h=600&fit=crop',
      likes: 234,
      comments: 18,
      caption: 'Welcome to Nancy Wing 🏠✨',
    },
    {
      image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=600&h=600&fit=crop',
      likes: 189,
      comments: 12,
      caption: 'Nicole Wing vibes 💜',
    },
    {
      image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=600&h=600&fit=crop',
      likes: 312,
      comments: 24,
      caption: 'Breakfast time! 🍳☕',
    },
    {
      image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=600&h=600&fit=crop',
      likes: 267,
      comments: 15,
      caption: 'Natalie Wing elegance ✨',
    },
    {
      image: 'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=600&h=600&fit=crop',
      likes: 421,
      comments: 31,
      caption: 'Noreen Wing bohemian style 🌿',
    },
    {
      image: 'https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=600&h=600&fit=crop',
      likes: 198,
      comments: 9,
      caption: 'Fresh garden mornings 🌺',
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="text-center mb-8">
        <a
          href="https://facebook.com/villaprince"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-3 text-[var(--charcoal)] hover:text-[#1877F2] transition-colors group"
        >
          <Facebook className="w-8 h-8" />
          <div className="text-left">
            <div className="text-xl font-serif">Villa Prince B&B</div>
            <div className="text-sm text-[var(--gray-text)] group-hover:text-[#1877F2] transition-colors">
              Follow us for daily updates
            </div>
          </div>
        </a>
      </div>

      {/* Feed Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {posts.map((post, index) => (
          <div
            key={index}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            className="relative aspect-square rounded-[5px] overflow-hidden cursor-pointer group"
          >
            {/* Image */}
            <img
              src={post.image}
              alt={post.caption}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />

            {/* Hover Overlay */}
            <div
              className={`absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-4 transition-opacity duration-300 ${
                hoveredIndex === index ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div className="flex items-center gap-6 text-white">
                <div className="flex items-center gap-2">
                  <ThumbsUp className="w-6 h-6" fill="white" />
                  <span className="font-semibold">{post.likes}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-6 h-6" fill="white" />
                  <span className="font-semibold">{post.comments}</span>
                </div>
              </div>
              <p className="text-white text-sm px-4 text-center">{post.caption}</p>
            </div>

            {/* Facebook Icon Badge */}
            <div className="absolute top-3 right-3 w-8 h-8 bg-[#1877F2] rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Facebook className="w-5 h-5 text-white" />
            </div>
          </div>
        ))}
      </div>

      {/* Follow CTA */}
      <div className="text-center mt-8">
        <a
          href="https://facebook.com/villaprince"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#1877F2] text-white font-semibold rounded-[10px] hover:shadow-lg transition-all"
        >
          <Facebook className="w-5 h-5" />
          Follow Villa Prince B&B
        </a>
      </div>
    </div>
  );
}
