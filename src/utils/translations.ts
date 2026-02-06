/**
 * Multi-language translations for Villa Prince
 * English, Shona, and Ndebele support
 */

export type Language = 'en' | 'sn' | 'nd';

export interface Translations {
  // Navigation
  nav: {
    home: string;
    rooms: string;
    dining: string;
    about: string;
    contact: string;
    bookNow: string;
    myBookings: string;
    language: string;
  };

  // Hero Section
  hero: {
    welcome: string;
    tagline: string;
    subtitle: string;
    cta: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    search: string;
  };

  // Rooms
  rooms: {
    title: string;
    viewDetails: string;
    bookRoom: string;
    perNight: string;
    available: string;
    fullyBooked: string;
    gardenView: string;
    poolView: string;
    executiveSuite: string;
    presidentialSuite: string;
  };

  // Amenities
  amenities: {
    title: string;
    freeWifi: string;
    pool: string;
    parking: string;
    breakfast: string;
    restaurant: string;
    security: string;
    airportTransfer: string;
    laundry: string;
  };

  // Booking
  booking: {
    title: string;
    selectDates: string;
    guestInfo: string;
    payment: string;
    confirmation: string;
    name: string;
    email: string;
    phone: string;
    specialRequests: string;
    total: string;
    bookNow: string;
    cancel: string;
    processing: string;
    success: string;
  };

  // Contact
  contact: {
    title: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
    getDirections: string;
    sendMessage: string;
    yourName: string;
    yourEmail: string;
    subject: string;
    message: string;
    send: string;
  };

  // Common
  common: {
    loading: string;
    error: string;
    success: string;
    back: string;
    next: string;
    submit: string;
    close: string;
    viewMore: string;
    learnMore: string;
    readMore: string;
    showLess: string;
  };

  // Days of week
  days: {
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  };

  // Months
  months: {
    january: string;
    february: string;
    march: string;
    april: string;
    may: string;
    june: string;
    july: string;
    august: string;
    september: string;
    october: string;
    november: string;
    december: string;
  };
}

export const translations: Record<Language, Translations> = {
  // ENGLISH
  en: {
    nav: {
      home: 'Home',
      rooms: 'Rooms',
      dining: 'Dining',
      about: 'About',
      contact: 'Contact',
      bookNow: 'Book Now',
      myBookings: 'My Bookings',
      language: 'Language'
    },
    hero: {
      welcome: 'Welcome to Villa Prince',
      tagline: 'Luxury Bed & Breakfast in Harare',
      subtitle: 'Experience unparalleled comfort and hospitality in the heart of Zimbabwe',
      cta: 'Book Your Stay',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      guests: 'Guests',
      search: 'Search Availability'
    },
    rooms: {
      title: 'Our Rooms',
      viewDetails: 'View Details',
      bookRoom: 'Book This Room',
      perNight: 'per night',
      available: 'Available',
      fullyBooked: 'Fully Booked',
      gardenView: 'Garden View',
      poolView: 'Pool View',
      executiveSuite: 'Executive Suite',
      presidentialSuite: 'Presidential Suite'
    },
    amenities: {
      title: 'Amenities',
      freeWifi: 'Free WiFi',
      pool: 'Swimming Pool',
      parking: 'Secure Parking',
      breakfast: 'Breakfast Included',
      restaurant: 'On-site Restaurant',
      security: '24/7 Security',
      airportTransfer: 'Airport Transfer',
      laundry: 'Laundry Service'
    },
    booking: {
      title: 'Complete Your Booking',
      selectDates: 'Select Dates',
      guestInfo: 'Guest Information',
      payment: 'Payment',
      confirmation: 'Confirmation',
      name: 'Full Name',
      email: 'Email Address',
      phone: 'Phone Number',
      specialRequests: 'Special Requests',
      total: 'Total',
      bookNow: 'Book Now',
      cancel: 'Cancel',
      processing: 'Processing...',
      success: 'Booking Successful!'
    },
    contact: {
      title: 'Contact Us',
      address: 'Address',
      phone: 'Phone',
      email: 'Email',
      hours: 'Opening Hours',
      getDirections: 'Get Directions',
      sendMessage: 'Send Message',
      yourName: 'Your Name',
      yourEmail: 'Your Email',
      subject: 'Subject',
      message: 'Message',
      send: 'Send'
    },
    common: {
      loading: 'Loading...',
      error: 'An error occurred',
      success: 'Success!',
      back: 'Back',
      next: 'Next',
      submit: 'Submit',
      close: 'Close',
      viewMore: 'View More',
      learnMore: 'Learn More',
      readMore: 'Read More',
      showLess: 'Show Less'
    },
    days: {
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
      sunday: 'Sunday'
    },
    months: {
      january: 'January',
      february: 'February',
      march: 'March',
      april: 'April',
      may: 'May',
      june: 'June',
      july: 'July',
      august: 'August',
      september: 'September',
      october: 'October',
      november: 'November',
      december: 'December'
    }
  },

  // SHONA
  sn: {
    nav: {
      home: 'Kumusha',
      rooms: 'Makamuri',
      dining: 'Kudya',
      about: 'Nezvedu',
      contact: 'Batana Nesu',
      bookNow: 'Bookha Izvozvi',
      myBookings: 'Mabookings Angu',
      language: 'Mutauro'
    },
    hero: {
      welcome: 'Munosvika kuVilla Prince',
      tagline: 'Luxury Bed & Breakfast muHarare',
      subtitle: 'Sununguka uye ugare zvakanaka mumwoyo meZimbabwe',
      cta: 'Bookha Nzvimbo Yako',
      checkIn: 'Kupinda',
      checkOut: 'Kubuda',
      guests: 'Vashanyi',
      search: 'Tsvaga Nzvimbo'
    },
    rooms: {
      title: 'Makamuri Edu',
      viewDetails: 'Ona Zvakawanda',
      bookRoom: 'Bookha Kamuri Iri',
      perNight: 'pahusiku',
      available: 'Inowanikwa',
      fullyBooked: 'Yakazara',
      gardenView: 'Garden View',
      poolView: 'Pool View',
      executiveSuite: 'Executive Suite',
      presidentialSuite: 'Presidential Suite'
    },
    amenities: {
      title: 'Zvinhu Zviripo',
      freeWifi: 'WiFi Yemahara',
      pool: 'Dziwa Rekushambira',
      parking: 'Nzvimbo Yekumisa Mota',
      breakfast: 'Mangwanani Kudya',
      restaurant: 'Restorendi',
      security: 'Chengetedzo 24/7',
      airportTransfer: 'Kutakura kuAirport',
      laundry: 'Kuwachisa Mbatya'
    },
    booking: {
      title: 'Pedza Booking Yako',
      selectDates: 'Sarudza Mazuva',
      guestInfo: 'Ruzivo Rwako',
      payment: 'Kubhadhara',
      confirmation: 'Kusimbisa',
      name: 'Zita Rakazara',
      email: 'Email Address',
      phone: 'Nhamba Yefoni',
      specialRequests: 'Zvido Zvako',
      total: 'Zvakazara',
      bookNow: 'Bookha Izvozvi',
      cancel: 'Rega',
      processing: 'Kuri kuita...',
      success: 'Booking Yakabuda!'
    },
    contact: {
      title: 'Batana Nesu',
      address: 'Kero',
      phone: 'Foni',
      email: 'Email',
      hours: 'Nguva Dzekuvhura',
      getDirections: 'Ona Direction',
      sendMessage: 'Tumira Meseji',
      yourName: 'Zita Rako',
      yourEmail: 'Email Yako',
      subject: 'Musoro',
      message: 'Meseji',
      send: 'Tumira'
    },
    common: {
      loading: 'Kuri kutakura...',
      error: 'Pane dambudziko',
      success: 'Kwabuda!',
      back: 'Dzoka',
      next: 'Tevera',
      submit: 'Tumira',
      close: 'Vhara',
      viewMore: 'Ona Zvimwe',
      learnMore: 'Dzidza Zvimwe',
      readMore: 'Verenga Zvimwe',
      showLess: 'Ratidza Zvishoma'
    },
    days: {
      monday: 'Muvhuro',
      tuesday: 'Chipiri',
      wednesday: 'Chitatu',
      thursday: 'China',
      friday: 'Chishanu',
      saturday: 'Mugovera',
      sunday: 'Svondo'
    },
    months: {
      january: 'Ndira',
      february: 'Kukadzi',
      march: 'Kurume',
      april: 'Kubvumbi',
      may: 'Chivabvu',
      june: 'Chikumi',
      july: 'Chikunguru',
      august: 'Nyamavhuvhu',
      september: 'Gunyana',
      october: 'Gumiguru',
      november: 'Mbudzi',
      december: 'Zvita'
    }
  },

  // NDEBELE
  nd: {
    nav: {
      home: 'Ekhaya',
      rooms: 'Amagumbi',
      dining: 'Ukudla',
      about: 'Ngathi',
      contact: 'Sixhumane',
      bookNow: 'Bhukha Manje',
      myBookings: 'Amabhukhingi Ami',
      language: 'Ulimi'
    },
    hero: {
      welcome: 'Siyakwamukela eVilla Prince',
      tagline: 'Luxury Bed & Breakfast eHarare',
      subtitle: 'Phila kuhle enhliziyweni yeZimbabwe',
      cta: 'Bhukha Indawo Yakho',
      checkIn: 'Ukungena',
      checkOut: 'Ukuphuma',
      guests: 'Abavakashi',
      search: 'Funga Indawo'
    },
    rooms: {
      title: 'Amagumbi Ethu',
      viewDetails: 'Bona Okunengi',
      bookRoom: 'Bhukha Igumbi Leli',
      perNight: 'ngobusuku',
      available: 'Iyatholakala',
      fullyBooked: 'Kugcwele',
      gardenView: 'Garden View',
      poolView: 'Pool View',
      executiveSuite: 'Executive Suite',
      presidentialSuite: 'Presidential Suite'
    },
    amenities: {
      title: 'Okutholakala',
      freeWifi: 'WiFi Yamahhala',
      pool: 'Indawo Yokubhukuda',
      parking: 'Indawo Yokumisa Imota',
      breakfast: 'Ukudla Kwasekuseni',
      restaurant: 'Indawo Yokudlela',
      security: 'Ukulondolozwa 24/7',
      airportTransfer: 'Ukuthuthwa eNdizeni',
      laundry: 'Ukuwasha Izingubo'
    },
    booking: {
      title: 'Qeda Ibhukhingi Lakho',
      selectDates: 'Khetha Izinsuku',
      guestInfo: 'Ulwazi Lwakho',
      payment: 'Ukubhadala',
      confirmation: 'Ukuqinisekisa',
      name: 'Igama Lakho Eligcwele',
      email: 'I-Email Address',
      phone: 'Inombolo Yefoni',
      specialRequests: 'Izicelo Zakho',
      total: 'Okupheleleyo',
      bookNow: 'Bhukha Manje',
      cancel: 'Yeka',
      processing: 'Kuyaqhubeka...',
      success: 'Ibhukhingi Liphumelelile!'
    },
    contact: {
      title: 'Sixhumane',
      address: 'Ikheli',
      phone: 'Ifoni',
      email: 'I-Email',
      hours: 'Isikhathi Sokuvula',
      getDirections: 'Bona Indlela',
      sendMessage: 'Thumela Umlayezo',
      yourName: 'Igama Lakho',
      yourEmail: 'I-Email Yakho',
      subject: 'Isihloko',
      message: 'Umlayezo',
      send: 'Thumela'
    },
    common: {
      loading: 'Kuyalayisha...',
      error: 'Kukhona iphutha',
      success: 'Kuphumelele!',
      back: 'Emuva',
      next: 'Okulandelayo',
      submit: 'Thumela',
      close: 'Vala',
      viewMore: 'Bona Okunengi',
      learnMore: 'Funda Okunengi',
      readMore: 'Bala Okunengi',
      showLess: 'Bonisa Okuncane'
    },
    days: {
      monday: 'UMvulo',
      tuesday: 'ULesibili',
      wednesday: 'OLwesithathu',
      thursday: 'ULwesine',
      friday: 'ULwesihlanu',
      saturday: 'UMgqibelo',
      sunday: 'ISonto'
    },
    months: {
      january: 'UMasingana',
      february: 'UNhlolanja',
      march: 'UMbimbitho',
      april: 'UMabasa',
      may: 'UNhlaba',
      june: 'UNhlangulana',
      july: 'UNtulikazi',
      august: 'UNcwaba',
      september: 'UMpandula',
      october: 'UMfumfu',
      november: 'ULwezi',
      december: 'UMpalakazi'
    }
  }
};

// Language names for selector
export const languageNames: Record<Language, string> = {
  en: 'English',
  sn: 'Shona',
  nd: 'Ndebele'
};
