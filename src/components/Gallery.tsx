// Temporarily disabled motion to fix CSP issue
import { useInView } from '../hooks/useInView';
import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, Download, Share2, Maximize2 } from 'lucide-react';

export function Gallery() {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);

  const images = [
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&h=600&fit=crop',
  ];

  const nextImage = () => {
    if (selectedImage !== null) {
      setImageLoaded(false);
      setSelectedImage((selectedImage + 1) % images.length);
    }
  };

  const prevImage = () => {
    if (selectedImage !== null) {
      setImageLoaded(false);
      setSelectedImage((selectedImage - 1 + images.length) % images.length);
    }
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') prevImage();
    if (e.key === 'ArrowRight') nextImage();
    if (e.key === 'Escape') setSelectedImage(null);
  };

  return (
    <section id="gallery" className="py-16 sm:py-24 bg-gradient-to-b from-[#FAF8F4] to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        {/* Premium Header */}
        <div
          ref={ref}
          className="text-center mb-12 sm:mb-16"
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? 'translateY(0)' : 'translateY(30px)',
            transition: 'opacity 0.8s, transform 0.8s'
          }}
        >
          <span className="inline-flex items-center gap-2 text-[#C9A45C] text-sm uppercase tracking-widest font-semibold bg-[#C9A45C]/10 px-4 py-2 rounded-full border border-[#C9A45C]/20">
            <ZoomIn className="w-4 h-4" />
            Gallery
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-cormorant text-[#2A2A2A] mt-6 mb-4 font-bold">
            Discover Villa Prince
          </h2>
          <p className="text-[#7A7A7A] max-w-2xl mx-auto mb-6">
            Explore our elegant accommodations and luxurious amenities
          </p>
          <div className="w-20 h-1 bg-gradient-to-r from-transparent via-[#C9A45C] to-transparent mx-auto" />
        </div>

        {/* Premium Gallery Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
          {images.map((image, index) => (
            <div
              key={index}
              onClick={() => {
                setSelectedImage(index);
                setImageLoaded(false);
              }}
              className="relative h-48 sm:h-64 overflow-hidden cursor-pointer group rounded-xl sm:rounded-2xl border border-gray-200 transition-all duration-600"
              style={{
                opacity: inView ? 1 : 0,
                transform: inView ? 'scale(1)' : 'scale(0.95)',
                transition: `opacity 0.6s ${index * 0.1}s, transform 0.6s ${index * 0.1}s`
              }}
            >
              {/* Image */}
              <img
                src={image}
                alt={`Gallery image ${index + 1}`}
                className="absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-110"
              />
              
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              
              {/* Hover icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-lg">
                  <Maximize2 className="w-5 h-5 sm:w-6 sm:h-6 text-[#C9A45C]" />
                </div>
              </div>

              {/* Image number badge */}
              <div className="absolute top-2 sm:top-3 left-2 sm:left-3 bg-black/50 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                {index + 1} / {images.length}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Premium Lightbox Modal */}
      {selectedImage !== null && (
        <div
          onClick={() => setSelectedImage(null)}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 sm:p-6"
          style={{
            opacity: 1,
            transition: 'opacity 0.3s',
            zoom: 1.33333
          }}
        >
          {/* Premium Header Bar */}
          <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/50 to-transparent p-4 sm:p-6 z-10">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#C9A45C]/10 backdrop-blur-sm border border-[#C9A45C]/20 flex items-center justify-center">
                  <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5 text-[#C9A45C]" />
                </div>
                <div>
                  <p className="text-white font-semibold text-sm sm:text-base">Villa Prince Gallery</p>
                  <p className="text-white/60 text-xs">
                    Image {selectedImage + 1} of {images.length}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // Share functionality
                  }}
                  className="hidden sm:flex w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur-sm items-center justify-center text-white transition-all rounded-xl border border-white/10"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    // Download functionality
                  }}
                  className="hidden sm:flex w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur-sm items-center justify-center text-white transition-all rounded-xl border border-white/10"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedImage(null)}
                  className="w-10 h-10 sm:w-12 sm:h-12 bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center text-white transition-all rounded-xl border border-white/10"
                >
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Buttons - Premium */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              prevImage();
            }}
            className="absolute left-2 sm:left-6 w-12 h-12 sm:w-14 sm:h-14 bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center text-white transition-all rounded-xl sm:rounded-2xl border border-white/10 shadow-luxury-lg group z-10"
          >
            <ChevronLeft className="w-6 h-6 sm:w-7 sm:h-7 group-hover:-translate-x-0.5 transition-transform" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              nextImage();
            }}
            className="absolute right-2 sm:right-6 w-12 h-12 sm:w-14 sm:h-14 bg-white/10 hover:bg-white/20 backdrop-blur-sm flex items-center justify-center text-white transition-all rounded-xl sm:rounded-2xl border border-white/10 shadow-luxury-lg group z-10"
          >
            <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 group-hover:translate-x-0.5 transition-transform" />
          </button>

          {/* Main Image with premium loading */}
          <div className="relative max-w-6xl w-full h-full flex items-center justify-center" style={{ zoom: 0.55 }}>
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-[#C9A45C]/20 border-t-[#C9A45C] rounded-full animate-spin" />
              </div>
            )}
            
            <img
              key={selectedImage}
              src={images[selectedImage]}
              alt={`Gallery image ${selectedImage + 1}`}
              onLoad={() => setImageLoaded(true)}
              className="max-w-full max-h-full object-contain rounded-lg sm:rounded-2xl shadow-luxury-lg transition-all duration-300"
              onClick={(e) => e.stopPropagation()}
              style={{
                opacity: imageLoaded ? 1 : 0,
              }}
            />
          </div>

          {/* Image Counter & Thumbnails - Bottom Bar */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-4 sm:p-6 z-10">
            <div className="max-w-7xl mx-auto">
              {/* Thumbnail strip */}
              <div className="flex gap-2 justify-center mb-4 overflow-x-auto pb-2 scrollbar-hide">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageLoaded(false);
                      setSelectedImage(idx);
                    }}
                    className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden flex-shrink-0 transition-all border-2 hover:scale-105 ${
                      idx === selectedImage
                        ? 'border-[#C9A45C] shadow-lg shadow-[#C9A45C]/50'
                        : 'border-white/20 hover:border-white/50'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === selectedImage && (
                      <div className="absolute inset-0 bg-[#C9A45C]/20 backdrop-blur-[1px]" />
                    )}
                  </button>
                ))}
              </div>

              {/* Navigation hint */}
              <p className="text-center text-white/60 text-xs">
                Use arrow keys to navigate • Press ESC to close
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
