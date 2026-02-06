import { useState, useEffect } from 'react';
import { MessageCircle, X, ExternalLink, Maximize2, Minimize2, Phone } from 'lucide-react';

interface WhatsAppWidgetProps {
  phoneNumber: string; // Format: +263771234567 (no spaces)
  businessName?: string;
}

export function WhatsAppWidget({ 
  phoneNumber, 
  businessName = 'Villa Prince' 
}: WhatsAppWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  // Clean phone number (remove spaces, dashes, etc.)
  const cleanPhone = phoneNumber.replace(/[\s\-\(\)]/g, '');

  // WhatsApp Web URL
  const whatsappWebUrl = `https://web.whatsapp.com/send?phone=${cleanPhone}`;

  // Open WhatsApp Web in new tab
  const openWhatsAppWeb = () => {
    window.open(whatsappWebUrl, '_blank', 'noopener,noreferrer');
  };

  // Toggle widget
  const toggleWidget = () => {
    setIsOpen(!isOpen);
  };

  // Close on ESC key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  return (
    <>
      {/* Floating WhatsApp Button */}
      {!isOpen && (
        <button
          onClick={toggleWidget}
          className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white rounded-full shadow-[0_12px_40px_rgba(37,211,102,0.4)] hover:shadow-[0_16px_50px_rgba(37,211,102,0.5)] hover:scale-110 transition-all duration-300 flex items-center justify-center group touch-manipulation"
          style={{ zoom: 0.75 }} // Account for global 75% zoom
          title="Chat with us on WhatsApp"
        >
          <MessageCircle className="w-8 h-8 group-hover:scale-110 transition-transform" strokeWidth={2.5} />
          
          {/* Pulse ring animations */}
          <div className="absolute inset-0 bg-[#25D366] rounded-full animate-ping opacity-30" />
          <div className="absolute inset-0 bg-[#25D366] rounded-full animate-pulse opacity-20" />
        </button>
      )}

      {/* WhatsApp Widget Panel */}
      {isOpen && (
        <>
          {/* Backdrop - Click to close */}
          <div
            className="fixed inset-0 z-40 bg-gradient-to-br from-[#0E2F2B]/60 via-[#0A2420]/60 to-[#0E2F2B]/60 backdrop-blur-sm"
            onClick={toggleWidget}
            style={{ zoom: 0.75 }}
          />
          
          {/* Widget Panel */}
          <div
            className={`fixed z-50 bg-white/95 backdrop-blur-xl rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.35)] border border-white/30 overflow-hidden transition-all duration-300 ${
              isMaximized
                ? 'inset-4'
                : 'bottom-6 right-6 w-96 h-[600px]'
            }`}
            style={{ zoom: 0.75 }} // Account for global 75% zoom
          >
            {/* Header */}
            <div className="bg-gradient-to-br from-[#0E2F2B] to-[#0A2420] px-4 py-4 flex items-center justify-between border-b border-white/10 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-[#25D366] to-[#128C7E] rounded-full flex items-center justify-center shadow-lg">
                  <MessageCircle className="w-6 h-6 text-white" strokeWidth={2.5} />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg">{businessName}</h3>
                  <div className="flex items-center gap-1.5 text-[#C9A45C] text-xs font-medium">
                    <div className="w-2 h-2 bg-[#25D366] rounded-full animate-pulse" />
                    Online • Ready to assist
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Maximize/Minimize */}
                <button
                  onClick={() => setIsMaximized(!isMaximized)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors backdrop-blur-sm"
                  title={isMaximized ? 'Minimize' : 'Maximize'}
                >
                  {isMaximized ? (
                    <Minimize2 className="w-5 h-5 text-white" />
                  ) : (
                    <Maximize2 className="w-5 h-5 text-white" />
                  )}
                </button>

                {/* Close */}
                <button
                  onClick={toggleWidget}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors backdrop-blur-sm border border-white/10"
                  title="Close"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="h-[calc(100%-76px)] bg-gradient-to-br from-[#FAF8F4] to-[#F5F2ED] flex flex-col items-center justify-center p-6">
              {/* WhatsApp Web Info */}
              <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center border border-gray-100">
                <div className="w-20 h-20 bg-gradient-to-br from-[#25D366] to-[#128C7E] rounded-full flex items-center justify-center mx-auto mb-5 shadow-lg">
                  <MessageCircle className="w-10 h-10 text-white" strokeWidth={2.5} />
                </div>

                <h3 className="text-2xl font-bold text-[#0E2F2B] mb-2">Let's Chat!</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">
                  Click below to connect with us on WhatsApp. We're here to help with bookings, inquiries, and recommendations.
                </p>

                <button
                  onClick={openWhatsAppWeb}
                  className="w-full bg-gradient-to-r from-[#25D366] to-[#128C7E] text-white px-6 py-4 rounded-xl hover:shadow-[0_12px_40px_rgba(37,211,102,0.3)] hover:scale-[1.02] transition-all duration-300 flex items-center justify-center gap-3 font-semibold text-lg group"
                >
                  <MessageCircle className="w-6 h-6 group-hover:scale-110 transition-transform" strokeWidth={2.5} />
                  <span>Open WhatsApp</span>
                  <ExternalLink className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>

                <p className="text-xs text-gray-500 mt-4 flex items-center justify-center gap-2">
                  <Phone className="w-3 h-3" />
                  Scan QR code on first use
                </p>
              </div>

              {/* Quick Actions */}
              <div className="mt-6 flex flex-wrap gap-3 justify-center">
                <a
                  href={`https://wa.me/${cleanPhone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-white hover:bg-gray-50 border-2 border-[#C9A45C] rounded-xl text-sm font-semibold text-[#0E2F2B] transition-all hover:shadow-lg hover:scale-105"
                >
                  Open on Phone
                </a>
                <a
                  href="https://business.whatsapp.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-white hover:bg-gray-50 border-2 border-gray-300 rounded-xl text-sm font-semibold text-gray-700 transition-all hover:shadow-lg hover:scale-105"
                >
                  WhatsApp Business
                </a>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}