// Removed motion to fix CSP issue
import { Play, Maximize2, RotateCw } from 'lucide-react';

export function Virtual360Tours() {
  const tours = [
    {
      wing: 'Nancy Wing',
      image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&h=600&fit=crop',
      available: true,
    },
    {
      wing: 'Nicole Wing',
      image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&h=600&fit=crop',
      available: true,
    },
    {
      wing: 'Natalie Wing',
      image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&h=600&fit=crop',
      available: true,
    },
    {
      wing: 'Noreen Wing',
      image: 'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=800&h=600&fit=crop',
      available: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {tours.map((tour, index) => (
        <div
          key={tour.wing}
          className="group relative h-80 bg-[var(--gray-light)] rounded-[5px] overflow-hidden cursor-pointer"
        >
          {/* Background Image */}
          <img
            src={tour.image}
            alt={tour.wing}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
          
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
          
          {/* Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <h3 className="text-white text-2xl font-serif mb-2">{tour.wing}</h3>
          </div>
        </div>
      ))}
    </div>
  );
}
