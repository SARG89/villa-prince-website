export const IntegrationLogos = {
  Xero: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <text x="60" y="78" fontSize="64" fontWeight="800" fill="white" textAnchor="middle" fontFamily="system-ui">X</text>
    </svg>
  ),
  
  QuickBooks: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <circle cx="60" cy="60" r="32" fill="white" opacity="0.95"/>
      <text x="60" y="75" fontSize="42" fontWeight="800" fill="#2CA01C" textAnchor="middle" fontFamily="system-ui">QB</text>
    </svg>
  ),
  
  Stripe: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <path d="M60 35 L85 55 L60 75 L35 55 Z" fill="white" opacity="0.95"/>
      <path d="M60 55 L85 75 L60 95 L35 75 Z" fill="white" opacity="0.65"/>
    </svg>
  ),
  
  GoCardless: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <path d="M35 50 Q60 32 85 50 T85 75 Q60 93 35 75 Z" fill="white" opacity="0.95"/>
      <circle cx="60" cy="62" r="14" fill="white"/>
    </svg>
  ),
  
  Gmail: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-24 h-24">
      <path d="M28 52 L60 72 L92 52 L92 88 L28 88 Z" fill="white" opacity="0.25"/>
      <path d="M28 52 L60 72 L92 52 L92 38 L60 58 L28 38 Z" fill="white" opacity="0.95"/>
      <path d="M28 52 L28 88" stroke="white" strokeWidth="2" opacity="0.6"/>
      <path d="M92 52 L92 88" stroke="white" strokeWidth="2" opacity="0.6"/>
    </svg>
  ),
  
  Outlook: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <circle cx="60" cy="60" r="32" stroke="white" strokeWidth="6" fill="none" opacity="0.95"/>
      <text x="60" y="75" fontSize="42" fontWeight="800" fill="white" textAnchor="middle" fontFamily="system-ui">O</text>
    </svg>
  ),
  
  'Google Maps': () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <path d="M60 32 C48 32 38 42 38 54 C38 70 60 92 60 92 C60 92 82 70 82 54 C82 42 72 32 60 32 Z" fill="white" opacity="0.95"/>
      <circle cx="60" cy="53" r="10" fill="#34A853"/>
    </svg>
  ),
  
  Checkatrade: () => (
    <svg viewBox="0 0 120 120" fill="none" className="w-20 h-20">
      <path d="M42 58 L54 70 L78 42" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.95"/>
      <rect x="32" y="32" width="56" height="56" rx="10" stroke="white" strokeWidth="5" fill="none" opacity="0.65"/>
    </svg>
  ),
};