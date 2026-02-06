export interface IndividualRoom {
  wingId: string;
  wingName: string;
  roomNumber: number;
  roomName: string; // e.g., "Nancy Wing - Room 1"
  
  // Pricing
  basePrice: number;
  
  // Physical specs
  size: string; // e.g., "35m²"
  bedType: string; // e.g., "1 Queen Bed"
  maxOccupancy: number;
  
  // View & Location
  view: string; // e.g., "Garden View", "City View", "Street View"
  floor: string; // e.g., "Ground Floor", "First Floor"
  
  // Unique features
  uniqueFeatures: string[]; // What makes this room different
  
  // Amenities specific to this room
  hasBalcony: boolean;
  hasKitchenette: boolean;
  bathroomType: string; // e.g., "En-suite with shower", "En-suite with bathtub"
  
  // Images
  images: string[];
  
  // Availability note
  popularityScore?: number; // 1-10, for showing "Most Popular" badge
  
  // Full description (can be filled in later)
  description?: string;
}

// Individual room data - TO BE POPULATED WITH REAL SPECS
export const individualRooms: IndividualRoom[] = [
  // =============== NANCY WING (3 rooms) ===============
  {
    wingId: 'nancy',
    wingName: 'The Nancy Wing',
    roomNumber: 1,
    roomName: 'Nancy Wing - Room 1',
    basePrice: 32,
    size: '40m²',
    bedType: '1 Queen Bed',
    maxOccupancy: 2,
    view: 'Garden View',
    floor: 'Ground Floor',
    uniqueFeatures: [
      'Largest room in Nancy Wing',
      'Direct garden access',
      'Wheelchair accessible',
      'Extra seating area'
    ],
    hasBalcony: false,
    hasKitchenette: false,
    bathroomType: 'En-suite with walk-in shower',
    images: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200&h=800&fit=crop',
    ],
    popularityScore: 8,
    description: 'Spacious ground floor room with easy garden access. Perfect for guests seeking convenience and comfort.'
  },
  {
    wingId: 'nancy',
    wingName: 'The Nancy Wing',
    roomNumber: 2,
    roomName: 'Nancy Wing - Room 2',
    basePrice: 32,
    size: '38m²',
    bedType: '1 Queen Bed',
    maxOccupancy: 2,
    view: 'Street View',
    floor: 'Ground Floor',
    uniqueFeatures: [
      'Close to shared lounge',
      'Near TV room',
      'Extra storage space'
    ],
    hasBalcony: false,
    hasKitchenette: false,
    bathroomType: 'En-suite with shower',
    images: [
      'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=1200&h=800&fit=crop',
    ],
    popularityScore: 6,
    description: 'Cozy room with convenient access to shared facilities. Ideal for social travelers.'
  },
  {
    wingId: 'nancy',
    wingName: 'The Nancy Wing',
    roomNumber: 3,
    roomName: 'Nancy Wing - Room 3',
    basePrice: 32,
    size: '36m²',
    bedType: '1 Queen Bed',
    maxOccupancy: 2,
    view: 'Garden View',
    floor: 'Ground Floor',
    uniqueFeatures: [
      'Quietest room in wing',
      'Away from main entrance',
      'Enhanced privacy'
    ],
    hasBalcony: false,
    hasKitchenette: false,
    bathroomType: 'En-suite with shower',
    images: [
      'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=1200&h=800&fit=crop',
    ],
    popularityScore: 7,
    description: 'Private and peaceful room at the back of the wing. Perfect for guests seeking tranquility.'
  },

  // =============== NICOLE WING (3 rooms) ===============
  {
    wingId: 'nicole',
    wingName: 'The Nicole Wing',
    roomNumber: 1,
    roomName: 'Nicole Wing - Room 1',
    basePrice: 36,
    size: '42m²',
    bedType: '1 Queen Bed',
    maxOccupancy: 2,
    view: 'City & Garden View',
    floor: 'First Floor',
    uniqueFeatures: [
      'Private balcony access',
      'Best views in Nicole Wing',
      'Corner room with dual windows',
      'Most spacious'
    ],
    hasBalcony: true,
    hasKitchenette: false,
    bathroomType: 'En-suite with modern shower',
    images: [
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&h=800&fit=crop',
    ],
    popularityScore: 9,
    description: 'Premium corner room with stunning dual views and private balcony. Our most requested room in Nicole Wing.'
  },
  {
    wingId: 'nicole',
    wingName: 'The Nicole Wing',
    roomNumber: 2,
    roomName: 'Nicole Wing - Room 2',
    basePrice: 36,
    size: '38m²',
    bedType: '2 Twin Beds',
    maxOccupancy: 2,
    view: 'Garden View',
    floor: 'First Floor',
    uniqueFeatures: [
      'Twin bed configuration',
      'Ideal for friends/colleagues',
      'Extra desk space',
      'Shared balcony access'
    ],
    hasBalcony: true,
    hasKitchenette: false,
    bathroomType: 'En-suite with shower',
    images: [
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200&h=800&fit=crop',
    ],
    popularityScore: 7,
    description: 'Flexible twin room perfect for business travelers or friends. Features modern workspace.'
  },
  {
    wingId: 'nicole',
    wingName: 'The Nicole Wing',
    roomNumber: 3,
    roomName: 'Nicole Wing - Room 3',
    basePrice: 36,
    size: '35m²',
    bedType: '1 Double Bed',
    maxOccupancy: 2,
    view: 'Street View',
    floor: 'First Floor',
    uniqueFeatures: [
      'Compact & efficient',
      'Great natural light',
      'Budget-friendly option',
      'Near second bathroom'
    ],
    hasBalcony: false,
    hasKitchenette: false,
    bathroomType: 'En-suite with shower',
    images: [
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&h=800&fit=crop',
    ],
    popularityScore: 5,
    description: 'Efficient and well-designed room offering excellent value. Perfect for budget-conscious travelers.'
  },

  // =============== NATALIE WING (1 room) ===============
  {
    wingId: 'natalie',
    wingName: 'The Natalie Wing',
    roomNumber: 1,
    roomName: 'The Natalie Suite',
    basePrice: 34,
    size: '90m²',
    bedType: '1 Double Bed',
    maxOccupancy: 2,
    view: 'Quiet Garden View',
    floor: 'Ground Floor',
    uniqueFeatures: [
      'Full apartment experience',
      'Separate living room',
      'Private kitchenette',
      'Wheelchair accessible',
      'Most private option'
    ],
    hasBalcony: false,
    hasKitchenette: true,
    bathroomType: 'En-suite with shower & wet room',
    images: [
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1200&h=800&fit=crop',
    ],
    popularityScore: 8,
    description: 'Spacious self-contained suite perfect for extended stays or couples seeking maximum privacy and independence.'
  },

  // =============== NOREEN WING (2 rooms) ===============
  {
    wingId: 'noreen',
    wingName: 'The Noreen Wing',
    roomNumber: 1,
    roomName: 'Noreen Wing - Room 1',
    basePrice: 45,
    size: '45m²',
    bedType: '1 King Bed',
    maxOccupancy: 2,
    view: 'Panoramic View',
    floor: 'Upper Floor',
    uniqueFeatures: [
      'Largest bed (King size)',
      'Best views in entire villa',
      'Private balcony',
      'Luxury bathroom with bathtub',
      'Premium toiletries included'
    ],
    hasBalcony: true,
    hasKitchenette: false,
    bathroomType: 'En-suite with bathtub & separate shower',
    images: [
      'https://images.unsplash.com/photo-1641417408614-adaa008d79c8?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&h=800&fit=crop',
    ],
    popularityScore: 10,
    description: 'Our most luxurious room featuring a king-size bed, stunning views, and premium amenities. The ultimate Villa Prince experience.'
  },
  {
    wingId: 'noreen',
    wingName: 'The Noreen Wing',
    roomNumber: 2,
    roomName: 'Noreen Wing - Room 2',
    basePrice: 45,
    size: '42m²',
    bedType: '1 Queen Bed',
    maxOccupancy: 2,
    view: 'Garden & City View',
    floor: 'Upper Floor',
    uniqueFeatures: [
      'Bohemian décor',
      'Artistic ambiance',
      'Shared private lounge access',
      'Premium bathroom'
    ],
    hasBalcony: true,
    hasKitchenette: false,
    bathroomType: 'En-suite with walk-in shower',
    images: [
      'https://images.unsplash.com/photo-1615875605825-5eb9bb5d52ac?w=1200&h=800&fit=crop',
      'https://images.unsplash.com/photo-1600121848594-d8644e57abab?w=1200&h=800&fit=crop',
    ],
    popularityScore: 9,
    description: 'Stylish bohemian room with artistic flair and modern comfort. Perfect for design-conscious guests.'
  }
];

// Helper functions
export function getRoomsByWing(wingId: string): IndividualRoom[] {
  return individualRooms.filter(room => room.wingId === wingId);
}

export function getRoomByWingAndNumber(wingId: string, roomNumber: number): IndividualRoom | undefined {
  return individualRooms.find(room => room.wingId === wingId && room.roomNumber === roomNumber);
}

export function getAllWings(): string[] {
  return Array.from(new Set(individualRooms.map(room => room.wingId)));
}

export function getMostPopularRooms(limit: number = 3): IndividualRoom[] {
  return [...individualRooms]
    .sort((a, b) => (b.popularityScore || 0) - (a.popularityScore || 0))
    .slice(0, limit);
}
