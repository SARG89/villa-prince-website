import { useEffect } from 'react';
import { Room } from '../utils/roomsData';

interface RoomSEOProps {
  room: Room;
}

export function RoomSEO({ room }: RoomSEOProps) {
  useEffect(() => {
    // Update page title
    document.title = `${room.name} - Villa Prince B&B | $${room.price}/night`;

    // Update meta description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute(
      'content',
      `${room.description} • ${room.bedConfiguration} • Sleeps ${room.maxOccupancy} • From $${room.price}/night at Villa Prince B&B, Harare, Zimbabwe.`
    );

    // Add Open Graph tags for social sharing
    const updateMetaTag = (property: string, content: string) => {
      let meta = document.querySelector(`meta[property="${property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    updateMetaTag('og:title', `${room.name} - Villa Prince B&B`);
    updateMetaTag('og:description', room.longDescription);
    updateMetaTag('og:image', room.image);
    updateMetaTag('og:type', 'website');

    // Cleanup function to restore default title when leaving the page
    return () => {
      document.title = 'Villa Prince - Family Bed & Breakfast in Harare, Zimbabwe';
    };
  }, [room]);

  // Structured data for SEO (JSON-LD)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    name: `Villa Prince - ${room.name}`,
    description: room.longDescription,
    image: room.gallery,
    priceRange: `$${room.price}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Harare',
      addressCountry: 'Zimbabwe',
    },
    offers: {
      '@type': 'Offer',
      price: room.price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
    amenityFeature: room.amenities.map((amenity) => ({
      '@type': 'LocationFeatureSpecification',
      name: amenity.label,
    })),
    numberOfRooms: room.maxOccupancy,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
