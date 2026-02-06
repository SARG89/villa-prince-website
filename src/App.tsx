import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Hero } from './components/Hero';
import { Navigation } from './components/Navigation';
import { Footer } from './components/Footer';
import { SocialProof } from './components/SocialProof';
import { AboutSection } from './components/AboutSection';
import { RoomsShowcase } from './components/RoomsShowcase';
import { PricingSection } from './components/PricingSection';
import { AmenitiesGrid } from './components/AmenitiesGrid';
import { DiningExperience } from './components/DiningExperience';
import { EnhancedFeatures } from './components/EnhancedFeatures';
import { RichMediaShowcase } from './components/RichMediaShowcase';
import { ContentHub } from './components/ContentHub';
import { LocationContact } from './components/LocationContact';
import { BookingWidget } from './components/BookingWidget';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ScrollProgress } from './components/ScrollProgress';
import { FloatingBookingBar } from './components/FloatingBookingBar';
import { BackToTop } from './components/BackToTop';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import { AIChatbot } from './components/AIChatbot';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';
import { RoomDetail } from './components/RoomDetail';
import { VillaAdminPanel } from './components/VillaAdminPanel';
import { RoomComparison } from './components/RoomComparison';
import { VillaDataInitializer } from './components/VillaDataInitializer';
import { IndividualRoomDetail } from './components/rooms/IndividualRoomDetail';
import { BookingConfirmation } from './components/booking/BookingConfirmation';
import { BookingCheckout } from './components/booking/BookingCheckout';
import { PaymentModal } from './components/booking/PaymentModal'; // ✅ NEW: Payment modal
import { GuestDashboard } from './components/guest/GuestDashboard';
import { FloorPlan } from './components/villa/FloorPlan';
import { BookingNotifications } from './components/villa/BookingNotifications';
import { ContactUs } from './components/ContactUs';
import { IndividualRoom } from './utils/individualRoomsData';
import { TenantConfigProvider } from './hooks/useTenantConfig';
import { features } from './config/features';
import { ErrorBoundary } from './components/ErrorBoundary'; // ✅ ENTERPRISE: Global error boundary

function HomePage({ onBookNow }: { onBookNow: (prefilledData?: { 
  checkIn: string; 
  checkOut: string; 
  guests: string;
  addOns?: {
    breakfast?: boolean;
    shuttle?: boolean;
    bbq?: boolean;
    laundry?: boolean;
    grocery?: boolean;
  };
}) => void }) {
  return (
    <>
      <Hero onBookNow={onBookNow} />
      <SocialProof />
      <AboutSection />
      <RoomsShowcase />
      <PricingSection onBookNow={(data) => {
        // ✅ Convert calculator data to booking format with add-ons
        console.log('📊 PricingSection onBookNow received:', data);
        const checkIn = new Date();
        checkIn.setDate(checkIn.getDate() + 1); // Tomorrow
        const checkOut = new Date(checkIn);
        checkOut.setDate(checkOut.getDate() + data.nights);
        
        const prefilledData = {
          checkIn: checkIn.toISOString().split('T')[0],
          checkOut: checkOut.toISOString().split('T')[0],
          guests: String(data.guests),
          addOns: data.addOns // ✅ NEW: Pass add-ons from calculator
        };
        console.log('📝 Calling HomePage onBookNow with:', prefilledData);
        onBookNow(prefilledData);
      }} />
      <AmenitiesGrid />
      <DiningExperience onBookNow={() => onBookNow()} />
      <EnhancedFeatures />
      <RichMediaShowcase />
      <ContentHub />
      <LocationContact />
    </>
  );
}

// ===== ROBUST ROUTING (FINAL - SINGLE SOURCE OF TRUTH IS URL) =====
type Page =
  | { type: 'home' }
  | { type: 'admin' }
  | { type: 'room'; slug: string }
  | { type: 'individual-room'; wingId: string; roomNumber: number }
  | { type: 'compare' }
  | { type: 'my-bookings' }
  | { type: 'floor-plan' }
  | { type: 'contact' }
  | { type: 'confirmation'; bookingId: string };

const DEBUG_ROUTER = false; // ✅ Production ready

const ADMIN_HASH = '/villa-admin';
const HOME_HASH = '/';

function normalizeHash(rawHash: string): string {
  // "#/villa-admin" -> "villa-admin"
  // "#villa-admin"  -> "villa-admin"
  // ""              -> ""
  return rawHash.replace(/^#\/?/, '').trim().toLowerCase();
}

function setHash(path: string) {
  // Always set as "#/something"
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const next = `#${normalized}`;
  if (window.location.hash !== next) window.location.hash = next;
}

function hasAdminQuery(): boolean {
  const qs = new URLSearchParams(window.location.search);
  const admin = (qs.get('admin') || '').toLowerCase();
  return admin === '1' || admin === 'true' || admin === 'yes';
}

function hasAdminToken(): boolean {
  // Makes admin "sticky" if hash is temporarily stripped
  return Boolean(localStorage.getItem('villa-admin-token'));
}

function isAdminHash(hash: string): boolean {
  // hash is normalized like "villa-admin" or "villa-admin/whatever"
  return hash === 'villa-admin' || hash.startsWith('villa-admin/');
}

function getPageFromLocation(prevPage?: Page): Page {
  const hash = normalizeHash(window.location.hash || '');

  // 1) Canonical admin route
  if (isAdminHash(hash) || hash === 'admin') return { type: 'admin' };

  // 2) Query fallback (Figma can strip hash)
  if (hasAdminQuery()) return { type: 'admin' };

  // 3) Sticky admin if we were already in admin and hash becomes blank during hydration
  if (hash === '' && prevPage?.type === 'admin') return { type: 'admin' };

  // 4) ✅ Token-based sticky admin - if user is logged in, stay in admin
  // This prevents logged-in admins from being kicked to homepage on refresh
  if (hash === '' && hasAdminToken()) {
    if (DEBUG_ROUTER) console.log('🔐 Token-based sticky admin activated');
    return { type: 'admin' };
  }
  
  // Rooms detail
  if (hash.startsWith('rooms/')) {
    const slug = hash.replace('rooms/', '');
    if (slug) return { type: 'room', slug };
  }

  // Individual room: room/wingId/roomNumber
  if (hash.startsWith('room/')) {
    const parts = hash.replace('room/', '').split('/');
    if (parts.length === 2) {
      const wingId = parts[0];
      const roomNumber = Number(parts[1]);
      if (wingId && !Number.isNaN(roomNumber)) {
        return { type: 'individual-room', wingId, roomNumber };
      }
    }
  }

  if (hash === 'compare') return { type: 'compare' };
  if (hash === 'my-bookings') return { type: 'my-bookings' };
  if (hash === 'floor-plan') return { type: 'floor-plan' };
  if (hash === 'contact') return { type: 'contact' };

  if (hash.startsWith('confirmation/')) {
    const bookingId = hash.replace('confirmation/', '');
    if (bookingId) return { type: 'confirmation', bookingId };
  }

  // Home canonical
  return { type: 'home' };
}

function isSamePage(a: Page, b: Page): boolean {
  if (a.type !== b.type) return false;
  switch (a.type) {
    case 'room':
      return (b as any).slug === a.slug;
    case 'individual-room':
      return (
        (b as any).wingId === a.wingId && (b as any).roomNumber === a.roomNumber
      );
    case 'confirmation':
      return (b as any).bookingId === a.bookingId;
    default:
      return true;
  }
}

function AppContent() {
  // ✅ Initialize from URL immediately
  const [page, setPage] = React.useState<Page>(() => {
    const initial = getPageFromLocation();
    if (DEBUG_ROUTER) console.log('🚀 INITIAL PAGE STATE:', initial);
    return initial;
  });

  // Keep latest page in a ref so our event listener does not need re-registering
  const pageRef = React.useRef<Page>(page);
  React.useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const [bookingOpen, setBookingOpen] = React.useState(false);
  const [prefilledBookingData, setPrefilledBookingData] = React.useState<{ 
    checkIn: string; 
    checkOut: string; 
    guests: string;
    addOns?: {
      breakfast?: boolean;
      shuttle?: boolean;
      bbq?: boolean;
      laundry?: boolean;
      grocery?: boolean;
    };
  } | null>(null);
  const [checkoutRoom, setCheckoutRoom] = React.useState<IndividualRoom | null>(null);
  const [checkoutDates, setCheckoutDates] = React.useState<{
    checkIn: Date;
    checkOut: Date;
    guests?: number;
  } | null>(null);
  const [showFloorPlan, setShowFloorPlan] = React.useState(false);

  // ✅ NEW: Track mobile menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  // ✅ NEW: Payment modal state
  const [paymentModalOpen, setPaymentModalOpen] = React.useState(false);
  const [pendingPaymentBooking, setPendingPaymentBooking] = React.useState<{
    bookingId: string;
    totalAmount: number;
    bookingSummary: {
      roomName: string;
      checkIn: string;
      checkOut: string;
      nights: number;
      guests: number;
    };
  } | null>(null);

  // ===== URL -> STATE SYNC (ONE LISTENER, ZERO RACE CONDITIONS) =====
  React.useEffect(() => {
    const sync = () => {
      const prev = pageRef.current;
      const next = getPageFromLocation(prev);

      // ✅ Auto-logout: Clear admin token when leaving admin panel
      if (prev.type === 'admin' && next.type !== 'admin') {
        localStorage.removeItem('villa-admin-token');
        localStorage.removeItem('villa-admin-token-expiry');
        if (DEBUG_ROUTER) console.log('🔒 AUTO-LOGOUT: Cleared admin token');
      }

      // ✅ If admin is intended but hash got stripped, restore canonical hash.
      if (next.type === 'admin') {
        const normalized = normalizeHash(window.location.hash || '');
        if (!isAdminHash(normalized)) setHash(ADMIN_HASH);
      }

      // ✅ Make home canonical "#/" (prevents empty-hash weirdness)
      if (next.type === 'home') {
        const raw = window.location.hash || '';
        if (raw === '' || raw === '#') setHash(HOME_HASH);
      }

      if (!isSamePage(prev, next)) {
        if (DEBUG_ROUTER) console.log('🔄 SYNC: Setting page to:', next);
        pageRef.current = next;
        setPage(next);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    // Run once on mount (fixes "hash didn't fire")
    sync();

    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);

    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  // ===== NAV HELPERS (CANONICAL HASH ONLY) =====
  const navigateToHome = () => setHash(HOME_HASH);
  const navigateToRoom = (slug: string) => setHash(`/rooms/${slug}`);
  const navigateToIndividualRoom = (wingId: string, roomNumber: number) =>
    setHash(`/room/${wingId}/${roomNumber}`);
  const navigateToCompare = () => setHash('/compare');
  const navigateToMyBookings = () => setHash('/my-bookings');
  const navigateToConfirmation = (bookingId: string) =>
    setHash(`/confirmation/${bookingId}`);
  const navigateToFloorPlan = () => setHash('/floor-plan');
  const navigateToContact = () => setHash('/contact');

  const handleBookRoom = (
    room: IndividualRoom,
    checkIn?: Date,
    checkOut?: Date,
    guests?: number
  ) => {
    setCheckoutRoom(room);
    if (checkIn && checkOut) setCheckoutDates({ checkIn, checkOut, guests });
  };

  const handleBookingSuccess = (bookingId: string) => {
    setCheckoutRoom(null);
    setCheckoutDates(null);
    navigateToConfirmation(bookingId);
  };

  // ===== RENDER ADMIN (NO NAV) =====
  if (page.type === 'admin') {
    if (DEBUG_ROUTER) console.log('✅ Admin panel rendering');
    return <VillaAdminPanel />;
  }

  // ===== MAIN SITE RENDER =====
  return (
    <div className="min-h-screen bg-white">
      <VillaDataInitializer />
      <LoadingOverlay />
      <ScrollProgress />
      <BookingNotifications />

      <Navigation
        onBookNow={() => setBookingOpen(true)}
        currentPage={page}
        onNavigateHome={navigateToHome}
        onNavigateToCompare={navigateToCompare}
        onNavigateToMyBookings={navigateToMyBookings}
        onShowFloorPlan={navigateToFloorPlan}
        onNavigateToIndividualRoom={navigateToIndividualRoom}
        onMenuOpenChange={setIsMobileMenuOpen} // ✅ NEW: Track menu state
      />

      {(() => {
        switch (page.type) {
          case 'home':
            return <HomePage onBookNow={(prefilledData) => {
              console.log('🏠 HomePage onBookNow called with:', prefilledData);
              if (prefilledData) {
                setPrefilledBookingData(prefilledData);
                console.log('✅ Prefilled data set');
              }
              setBookingOpen(true);
              console.log('✅ Booking widget opened');
            }} />;

          case 'compare':
            return (
              <div className="pt-24 pb-16">
                <div className="max-w-7xl mx-auto px-6 lg:px-12">
                  <button
                    onClick={navigateToHome}
                  className="inline-flex items-center gap-2 text-[var(--gold)] hover:underline mb-8"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Home
                  </button>
                  <RoomComparison onBookNow={() => setBookingOpen(true)} />
                </div>
              </div>
            );

          case 'individual-room':
            return (
              <IndividualRoomDetail
                wingId={page.wingId}
                roomNumber={page.roomNumber}
                onBack={navigateToHome}
                onBookNow={handleBookRoom}
              />
            );

          case 'confirmation':
            return (
              <BookingConfirmation
                bookingId={page.bookingId}
                onBackHome={navigateToHome}
              />
            );

          case 'my-bookings':
            return <GuestDashboard onClose={navigateToHome} />;

          case 'floor-plan':
            return (
              <FloorPlan
                onSelectRoom={navigateToIndividualRoom}
                onClose={navigateToHome}
              />
            );

          case 'contact':
            return <ContactUs />;

          case 'room':
            return page.slug ? (
              <RoomDetail
                slug={page.slug}
                onNavigateHome={navigateToHome}
                onNavigateToRoom={navigateToRoom}
                onSelectIndividualRoom={navigateToIndividualRoom}
              />
            ) : null;

          default:
            // default is room detail when not matched above
            console.log('🔍 Rendering RoomDetail for page:', page);
            return (
              <RoomDetail
                slug={(page as any).slug}
                onNavigateHome={navigateToHome}
                onNavigateToRoom={navigateToRoom}
                onSelectIndividualRoom={navigateToIndividualRoom}
              />
            );
        }
      })()}

      <Footer />
      <FloatingBookingBar 
        onBookNow={() => setBookingOpen(true)} 
        isMenuOpen={isMobileMenuOpen} // ✅ NEW: Hide when mobile menu is open
      />
      <BackToTop />
      <WhatsAppWidget />
      
      {/* Phase 2+ Features - Controlled by Feature Flags */}
      {features.chatbot && <AIChatbot />}
      {features.pwaInstall && <PWAInstallPrompt />}

      <BookingWidget 
        open={bookingOpen} 
        onClose={() => {
          setBookingOpen(false);
          setPrefilledBookingData(null);
        }}
        initialCheckIn={prefilledBookingData?.checkIn}
        initialCheckOut={prefilledBookingData?.checkOut}
        initialGuests={prefilledBookingData?.guests}
        initialAddOns={prefilledBookingData?.addOns} // ✅ NEW: Pass add-ons from calculator
        onBookingCreated={(bookingId, room) => {
          // ✅ NEW: When booking is created from BookingWidget, open payment modal
          console.log('🎉 Booking created from BookingWidget:', bookingId, room);
          
          // Calculate nights from prefilled data
          const checkIn = prefilledBookingData?.checkIn || '';
          const checkOut = prefilledBookingData?.checkOut || '';
          const guests = parseInt(prefilledBookingData?.guests || '2');
          
          let nights = 0;
          if (checkIn && checkOut) {
            const start = new Date(checkIn);
            const end = new Date(checkOut);
            nights = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
          }
          
          // Get total from pricing calculation (should match what was displayed)
          const roomPrices: { [key: string]: number } = {
            nancy: 32,
            nicole: 36,
            natalie: 34,
            noreen: 45,
          };
          
          const roomPrice = roomPrices[room.wingId] || room.basePrice;
          let totalAmount = roomPrice * nights;
          
          // Add add-ons
          if (prefilledBookingData?.addOns) {
            if (prefilledBookingData.addOns.breakfast) totalAmount += 8 * guests * nights;
            if (prefilledBookingData.addOns.shuttle) totalAmount += 20;
            if (prefilledBookingData.addOns.bbq) totalAmount += 30;
            if (prefilledBookingData.addOns.laundry) totalAmount += 15;
            if (prefilledBookingData.addOns.grocery) totalAmount += 25;
          }
          
          // Open payment modal
          setPendingPaymentBooking({
            bookingId,
            totalAmount,
            bookingSummary: {
              roomName: room.roomName,
              checkIn,
              checkOut,
              nights,
              guests,
            },
          });
          setPaymentModalOpen(true);
        }}
      />

      {checkoutRoom && (
        <BookingCheckout
          room={checkoutRoom}
          onClose={() => {
            setCheckoutRoom(null);
            setCheckoutDates(null);
          }}
          onSuccess={handleBookingSuccess}
          initialCheckIn={checkoutDates?.checkIn}
          initialCheckOut={checkoutDates?.checkOut}
          initialGuests={checkoutDates?.guests}
        />
      )}

      {showFloorPlan && (
        <FloorPlan
          onSelectRoom={navigateToIndividualRoom}
          onClose={() => setShowFloorPlan(false)}
        />
      )}

      {paymentModalOpen && pendingPaymentBooking && (
        <PaymentModal
          open={paymentModalOpen}
          bookingId={pendingPaymentBooking.bookingId}
          totalAmount={pendingPaymentBooking.totalAmount}
          bookingSummary={pendingPaymentBooking.bookingSummary}
          onClose={() => {
            setPaymentModalOpen(false);
            setPendingPaymentBooking(null);
          }}
          onSuccess={(bookingId) => {
            // ✅ Payment successful - close modal and navigate to confirmation
            setPaymentModalOpen(false);
            setPendingPaymentBooking(null);
            handleBookingSuccess(bookingId);
          }}
        />
      )}
    </div>
  );
}

// Wrap with TenantConfigProvider for multi-tenant theming
export default function App() {
  return (
    <TenantConfigProvider>
      <ErrorBoundary>
        <AppContent />
      </ErrorBoundary>
    </TenantConfigProvider>
  );
}