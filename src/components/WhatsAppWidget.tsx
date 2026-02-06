import { useState } from 'react';
import { X, Zap, Clock, MessageCircle } from 'lucide-react';

export function WhatsAppWidget() {
  const [isOpen, setIsOpen] = useState(false);
  
  // Villa Prince WhatsApp number - replace with actual number
  const phoneNumber = '263787718449'; // Format: country code + number without +
  const message = encodeURIComponent('Hello! I would like to inquire about booking a room at Villa Prince.');

  const handleWhatsAppClick = () => {
    window.open(`https://wa.me/${phoneNumber}?text=${message}`, '_blank');
    setIsOpen(false);
  };

  return (
    <>
      {/* Premium WhatsApp Button */}
      <div className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-40">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-[#25D366] to-[#20BA5A] rounded-full shadow-luxury-lg flex items-center justify-center transition-all hover:scale-105 group overflow-hidden"
          aria-label="WhatsApp Chat"
        >
          {/* WhatsApp Icon SVG */}
          <svg
            viewBox="0 0 32 32"
            className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 fill-white drop-shadow-lg"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M16 0C7.163 0 0 7.163 0 16c0 2.828.737 5.587 2.137 8.016L.051 31.129a.5.5 0 00.617.617l7.113-2.086A15.936 15.936 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333c-2.547 0-5.037-.728-7.193-2.104a.5.5 0 00-.363-.063l-4.745 1.392 1.392-4.745a.5.5 0 00-.063-.363A13.277 13.277 0 012.667 16c0-7.364 5.969-13.333 13.333-13.333S29.333 8.636 29.333 16 23.364 29.333 16 29.333z" />
            <path d="M23.201 18.924c-.366-.183-2.165-1.068-2.5-1.189-.335-.122-.579-.183-.823.183-.244.366-.946 1.189-1.159 1.433-.213.244-.427.275-.793.092-.366-.183-1.545-.57-2.943-1.816-1.088-.971-1.823-2.169-2.036-2.535-.213-.366-.023-.564.16-.746.165-.165.366-.427.549-.641.183-.213.244-.366.366-.61.122-.244.061-.458-.031-.641-.092-.183-.823-1.982-1.128-2.714-.297-.713-.599-.616-.823-.627-.213-.011-.458-.013-.702-.013s-.641.092-.977.458c-.335.366-1.281 1.251-1.281 3.051s1.311 3.539 1.494 3.783c.183.244 2.583 3.943 6.26 5.529.874.378 1.557.603 2.088.772.878.279 1.677.24 2.309.145.704-.105 2.165-.885 2.47-1.739.305-.854.305-1.586.213-1.739-.092-.153-.336-.244-.702-.427z" />
          </svg>

          {/* Pulsing ring animation */}
          <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-50" />
        </button>
      </div>

      {/* Premium Chat Popup */}
      {isOpen && (
        <div className="fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm sm:w-96 bg-white rounded-2xl shadow-luxury-lg overflow-hidden transition-all">
          {/* Premium Header */}
          <div className="relative bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] p-5 overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#C9A45C]/10 rounded-full blur-2xl" />
            
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/* Avatar with status */}
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#25D366] to-[#20BA5A] flex items-center justify-center shadow-lg">
                    <svg
                      viewBox="0 0 32 32"
                      className="w-7 h-7 fill-white"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M16 0C7.163 0 0 7.163 0 16c0 2.828.737 5.587 2.137 8.016L.051 31.129a.5.5 0 00.617.617l7.113-2.086A15.936 15.936 0 0016 32c8.837 0 16-7.163 16-16S24.837 0 16 0zm0 29.333c-2.547 0-5.037-.728-7.193-2.104a.5.5 0 00-.363-.063l-4.745 1.392 1.392-4.745a.5.5 0 00-.063-.363A13.277 13.277 0 012.667 16c0-7.364 5.969-13.333 13.333-13.333S29.333 8.636 29.333 16 23.364 29.333 16 29.333z" />
                      <path d="M23.201 18.924c-.366-.183-2.165-1.068-2.5-1.189-.335-.122-.579-.183-.823.183-.244.366-.946 1.189-1.159 1.433-.213.244-.427.275-.793.092-.366-.183-1.545-.57-2.943-1.816-1.088-.971-1.823-2.169-2.036-2.535-.213-.366-.023-.564.16-.746.165-.165.366-.427.549-.641.183-.213.244-.366.366-.61.122-.244.061-.458-.031-.641-.092-.183-.823-1.982-1.128-2.714-.297-.713-.599-.616-.823-.627-.213-.011-.458-.013-.702-.013s-.641.092-.977.458c-.335.366-1.281 1.251-1.281 3.051s1.311 3.539 1.494 3.783c.183.244 2.583 3.943 6.26 5.529.874.378 1.557.603 2.088.772.878.279 1.677.24 2.309.145.704-.105 2.165-.885 2.47-1.739.305-.854.305-1.586.213-1.739-.092-.153-.336-.244-.702-.427z" />
                    </svg>
                  </div>
                  {/* Online status indicator */}
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                </div>
                
                <div>
                  <div className="text-white font-semibold font-cormorant text-lg">Villa Prince</div>
                  <div className="flex items-center gap-1.5 text-white/80 text-xs">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                    Online • Replies instantly
                  </div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors p-1.5 hover:bg-white/10 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Chat Body - Premium */}
          <div className="p-5 bg-gradient-to-b from-[#FAF8F4] to-white min-h-[200px] flex flex-col justify-end relative overflow-hidden">
            {/* Decorative pattern */}
            <div className="absolute inset-0 opacity-[0.03]" style={{
              backgroundImage: 'radial-gradient(circle, #C9A45C 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }} />
            
            {/* Welcome Message Bubble */}
            <div className="relative bg-white p-4 rounded-2xl rounded-tl-sm shadow-md max-w-[85%] border border-gray-100">
              <div className="flex items-start gap-2 mb-2">
                <span className="text-2xl">👋</span>
                <div>
                  <p className="text-sm text-[#2A2A2A] font-medium mb-1">
                    Hello! Welcome to Villa Prince
                  </p>
                  <p className="text-sm text-[#7A7A7A] leading-relaxed">
                    How can we help you today? Feel free to ask about our rooms, availability, or any special requests!
                  </p>
                </div>
              </div>
              
              {/* Quick replies */}
              <div className="mt-3 space-y-2">
                <button className="w-full text-left text-xs bg-[#FAF8F4] hover:bg-[#F5F2ED] text-[#2A2A2A] px-3 py-2 rounded-lg transition-colors border border-gray-200">
                  💬 Check room availability
                </button>
                <button className="w-full text-left text-xs bg-[#FAF8F4] hover:bg-[#F5F2ED] text-[#2A2A2A] px-3 py-2 rounded-lg transition-colors border border-gray-200">
                  📋 View pricing & amenities
                </button>
              </div>

              <div className="flex items-center gap-1 mt-3 text-xs text-[#7A7A7A]">
                <Clock className="w-3 h-3" />
                Just now
              </div>
            </div>
          </div>

          {/* Premium Footer with CTA */}
          <div className="p-4 bg-white border-t border-gray-100">
            <button
              onClick={handleWhatsAppClick}
              className="relative w-full py-3.5 bg-gradient-to-r from-[#25D366] to-[#20BA5A] hover:shadow-lg hover:shadow-[#25D366]/30 text-white font-semibold transition-all flex items-center justify-center gap-2 rounded-xl overflow-hidden group hover:scale-102"
            >
              <MessageCircle className="w-5 h-5 relative z-10" />
              <span className="relative z-10">Start Chat on WhatsApp</span>
              <Zap className="w-4 h-4 relative z-10" />
            </button>
            
            {/* Trust indicator */}
            <p className="text-center text-xs text-[#7A7A7A] mt-3 flex items-center justify-center gap-1">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              Instant response guaranteed
            </p>
          </div>
        </div>
      )}
    </>
  );
}