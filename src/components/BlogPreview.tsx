// Removed motion to fix CSP issue
import { Calendar, ArrowRight, Clock } from 'lucide-react';

export function BlogPreview() {
  const posts = [
    {
      title: 'Top 10 Things to Do in Harare',
      excerpt: 'Discover the hidden gems and must-visit attractions in Zimbabwe\'s vibrant capital city. From the National Gallery to local markets...',
      image: 'https://images.unsplash.com/photo-1523805009345-7448845a9e53?w=800&h=600&fit=crop',
      category: 'Travel Guide',
      date: 'January 10, 2026',
      readTime: '8 min read',
      author: 'Villa Prince Team',
    },
    {
      title: 'Business Travel Tips for Harare',
      excerpt: 'Essential advice for professionals visiting Harare for work. Learn about the best coworking spaces, meeting venues, and networking...',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
      category: 'Business',
      date: 'January 5, 2026',
      readTime: '6 min read',
      author: 'Jean Mutasa',
    },
    {
      title: 'Exploring Zimbabwean Cuisine',
      excerpt: 'A culinary journey through traditional and modern Zimbabwean food. From sadza to local delicacies, discover flavors that define...',
      image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=600&fit=crop',
      category: 'Food & Culture',
      date: 'December 28, 2025',
      readTime: '10 min read',
      author: 'Hazel Ncube',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h3 className="text-3xl font-serif text-[var(--charcoal)] mb-3">
          Discover Harare & Zimbabwe
        </h3>
        <p className="text-[var(--gray-text)] max-w-2xl mx-auto">
          Travel guides, local insights, and tips from our team to help you make the most of your visit
        </p>
      </div>

      {/* Blog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {posts.map((post, index) => (
          <article
            key={post.title}
            className="group bg-white rounded-[8px] overflow-hidden shadow-luxury hover:shadow-luxury-hover hover:-translate-y-2 transition-all cursor-pointer"
          >
            {/* Featured Image */}
            <div className="relative h-56 overflow-hidden">
              <img
                src={post.image}
                alt={post.title}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              
              {/* Category Badge */}
              <div className="absolute top-4 left-4 bg-[var(--gold)] text-white px-3 py-1 rounded-full text-xs font-semibold">
                {post.category}
              </div>

              {/* Read Time */}
              <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {post.readTime}
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Meta */}
              <div className="flex items-center gap-3 text-sm text-[var(--gray-text)] mb-3">
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {post.date}
                </div>
                <span>•</span>
                <span>{post.author}</span>
              </div>

              {/* Title */}
              <h4 className="text-xl font-serif text-[var(--charcoal)] mb-3 group-hover:text-[var(--gold)] transition-colors">
                {post.title}
              </h4>

              {/* Excerpt */}
              <p className="text-[var(--gray-text)] text-sm leading-relaxed mb-4" style={{ 
                display: '-webkit-box',
                WebkitLineClamp: 3,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {post.excerpt}
              </p>

              {/* Read More Link */}
              <div className="flex items-center gap-2 text-[var(--gold)] font-semibold text-sm group-hover:gap-3 transition-all">
                Read Article
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* View All CTA */}
      <div className="text-center pt-8">
        <button className="px-8 py-3 border border-[var(--gold)] text-[var(--gold)] font-semibold hover:bg-[var(--gold)] hover:text-white transition-all duration-300 rounded-[10px] inline-flex items-center gap-2">
          View All Articles
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
