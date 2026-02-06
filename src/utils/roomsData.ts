export interface Room {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  price: number;
  priceDisplay: string;
  image: string;
  gallery: string[];
  features: string[];
  description: string;
  longDescription: string;
  amenities: {
    icon: string;
    label: string;
  }[];
  bedConfiguration: string;
  maxOccupancy: number;
  size: string;
  view: string;
  personality: string;
  individualRooms: number; // Number of individual rooms in this wing
}

export const rooms: Room[] = [
  {
    id: 'nancy',
    slug: 'nancy-wing',
    name: 'The Nancy Wing',
    shortName: 'Nancy Wing',
    price: 32,
    priceDisplay: 'From $32',
    image: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=800&fit=crop',
    gallery: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=1200&h=800&fit=crop',
    ],
    features: ['3 En-Suite Rooms', 'Shared Lounge', 'TV Rooms', 'Kitchen Access'],
    description: 'Our foundational apartment named after our first-born daughter.',
    longDescription: 'The Nancy Wing represents the foundation of Villa Prince, named lovingly after our first-born daughter. This spacious wing features three beautifully appointed en-suite rooms, each designed with comfort and privacy in mind. Guests enjoy access to a shared lounge area perfect for socializing, multiple TV rooms for entertainment, and a fully-equipped communal kitchen. The Nancy Wing combines affordability with comfort, making it ideal for families, small groups, or long-term stays.',
    amenities: [
      { icon: 'wifi', label: 'Free WiFi' },
      { icon: 'coffee', label: 'Kitchen Access' },
      { icon: 'tv', label: 'TV Rooms' },
      { icon: 'wind', label: 'Air Conditioning' },
      { icon: 'users', label: 'Shared Lounge' },
      { icon: 'utensils', label: 'Dining Area' },
      { icon: 'bath', label: 'Private Bathrooms' },
      { icon: 'shield', label: 'Secure Entry' },
    ],
    bedConfiguration: '3 rooms with queen beds',
    maxOccupancy: 6,
    size: '120m²',
    view: 'Garden View',
    personality: 'Practical and welcoming with a family-first atmosphere',
    individualRooms: 3,
  },
  {
    id: 'nicole',
    slug: 'nicole-wing',
    name: 'The Nicole Wing',
    shortName: 'Nicole Wing',
    price: 36,
    priceDisplay: 'From $36',
    image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200&h=800&fit=crop',
    gallery: [
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&h=800&fit=crop',
    ],
    features: ['3 Bedrooms', '2 Bathrooms', 'Private Balcony', 'Modern Design'],
    description: 'Full of color, spunk and sass while maintaining its modernity.',
    longDescription: 'The Nicole Wing bursts with personality, reflecting the vibrant spirit of our second daughter. This modern apartment features three stylish bedrooms complemented by two contemporary bathrooms. The crown jewel is the private balcony offering stunning views and a perfect spot for morning coffee or evening relaxation. Bold colors and contemporary design elements create an energetic yet sophisticated atmosphere that appeals to style-conscious travelers seeking both comfort and character.',
    amenities: [
      { icon: 'wifi', label: 'Free WiFi' },
      { icon: 'coffee', label: 'Coffee Maker' },
      { icon: 'tv', label: 'Smart TV' },
      { icon: 'wind', label: 'Air Conditioning' },
      { icon: 'maximize', label: 'Private Balcony' },
      { icon: 'bath', label: '2 Modern Bathrooms' },
      { icon: 'droplet', label: 'Hot Water' },
      { icon: 'sun', label: 'Natural Light' },
    ],
    bedConfiguration: '2 queen beds, 1 double bed',
    maxOccupancy: 6,
    size: '95m²',
    view: 'City & Garden View',
    personality: 'Vibrant and modern with bold design choices',
    individualRooms: 3,
  },
  {
    id: 'natalie',
    slug: 'natalie-wing',
    name: 'The Natalie Wing',
    shortName: 'Natalie Wing',
    price: 34,
    priceDisplay: 'From $34',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&h=800&fit=crop',
    gallery: [
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=1200&h=800&fit=crop',
    ],
    features: ['1-Bedroom Suite', 'En-Suite Bathroom', 'Wet Room', 'Classic Comfort'],
    description: 'Part of our original structure with timeless appeal.',
    longDescription: 'The Natalie Wing embodies timeless elegance as part of Villa Prince\'s original structure. This charming one-bedroom suite features classic design elements that have stood the test of time. The en-suite bathroom and additional wet room provide both convenience and luxury. Perfect for couples or solo travelers, the Natalie Wing offers an intimate retreat with all the comforts of home. Its classic aesthetic creates a warm, inviting atmosphere that feels both refined and relaxing.',
    amenities: [
      { icon: 'wifi', label: 'Free WiFi' },
      { icon: 'coffee', label: 'Tea & Coffee' },
      { icon: 'tv', label: 'Television' },
      { icon: 'wind', label: 'Air Conditioning' },
      { icon: 'bath', label: 'En-Suite Bathroom' },
      { icon: 'shower', label: 'Wet Room' },
      { icon: 'book', label: 'Reading Nook' },
      { icon: 'moon', label: 'Blackout Curtains' },
    ],
    bedConfiguration: '1 queen bed',
    maxOccupancy: 2,
    size: '45m²',
    view: 'Quiet Garden View',
    personality: 'Classic and timeless with understated elegance',
    individualRooms: 1,
  },
  {
    id: 'noreen',
    slug: 'noreen-wing',
    name: 'The Noreen Wing',
    shortName: 'Noreen Wing',
    price: 45,
    priceDisplay: 'From $45',
    image: 'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=1200&h=800&fit=crop',
    gallery: [
      'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1615875605825-5eb9bb5d52ac?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1600121848594-d8644e57abab?w=1200&h=800&fit=crop',
    ],
    features: ['2 En-Suite Bedrooms', 'Private Lounge', 'Balcony', 'Bohemian Style'],
    description: 'Modern with a bohemian vibe for style-conscious guests.',
    longDescription: 'The Noreen Wing represents the pinnacle of style at Villa Prince, named after our youngest daughter. This premium wing features two spacious en-suite bedrooms, each a sanctuary of comfort. The private lounge provides an exclusive space for relaxation and entertaining, while the balcony offers a peaceful outdoor retreat. Bohemian-inspired décor with modern amenities creates a unique atmosphere that appeals to discerning travelers seeking something special. Perfect for families, friends, or couples wanting extra space and privacy.',
    amenities: [
      { icon: 'wifi', label: 'Premium WiFi' },
      { icon: 'coffee', label: 'Espresso Machine' },
      { icon: 'tv', label: 'Smart TV' },
      { icon: 'wind', label: 'Climate Control' },
      { icon: 'sofa', label: 'Private Lounge' },
      { icon: 'maximize', label: 'Private Balcony' },
      { icon: 'bath', label: '2 Luxury Bathrooms' },
      { icon: 'sparkles', label: 'Premium Toiletries' },
    ],
    bedConfiguration: '2 queen beds',
    maxOccupancy: 4,
    size: '85m²',
    view: 'Panoramic View',
    personality: 'Bohemian-chic with artistic flair and modern luxury',
    individualRooms: 2,
  },
];

export function getRoomBySlug(slug: string): Room | undefined {
  return rooms.find(room => room.slug === slug);
}

export function getRelatedRooms(currentRoomId: string, limit: number = 3): Room[] {
  return rooms
    .filter(room => room.id !== currentRoomId)
    .slice(0, limit);
}