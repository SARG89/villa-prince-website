import { Facebook, Instagram, Twitter, Linkedin, MapPin, Phone, Mail, Heart, Award, Shield } from 'lucide-react';

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-gradient-to-br from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] text-white overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-[#C9A45C]/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-[#C9A45C]/5 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
      
      {/* Premium Gold divider line */}
      <div className="h-[2px] bg-gradient-to-r from-transparent via-[#C9A45C] to-transparent" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12 sm:py-16">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-12">
          {/* Brand Section - Premium */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="mb-6">
              <h3 className="text-3xl sm:text-4xl font-cormorant font-bold mb-2">
                Villa <span className="text-[#C9A45C]">Prince</span>
              </h3>
              <div className="flex items-center gap-2 text-[#C9A45C]/80 text-sm mb-4">
                <Award className="w-4 h-4" />
                <span>Family-Owned Excellence Since 2020</span>
              </div>
            </div>
            <p className="text-white/70 text-sm leading-relaxed mb-6">
              A family-owned bed & breakfast in Harare. Where comfort meets hospitality, and every guest becomes part of our family.
            </p>
            
            {/* Trust Badges */}
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2">
                <Shield className="w-4 h-4 text-[#C9A45C]" />
                <span className="text-xs text-white/80">SSL Secured</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2">
                <Heart className="w-4 h-4 text-red-400" />
                <span className="text-xs text-white/80">100% Satisfaction</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-6 text-white text-lg flex items-center gap-2">
              <div className="w-1 h-6 bg-[#C9A45C] rounded-full" />
              Quick Links
            </h4>
            <ul className="space-y-3">
              {[
                { href: '#about', label: 'About Us' },
                { href: '#rooms', label: 'Rooms & Suites' },
                { href: '#amenities', label: 'Amenities' },
                { href: '#dining', label: 'Dining' },
                { href: '#contact', label: 'Location & Contact' },
              ].map((link, index) => (
                <li key={index}>
                  <a
                    href={link.href}
                    className="group text-white/70 hover:text-[#C9A45C] transition-all text-sm flex items-center gap-2"
                  >
                    <span className="w-0 group-hover:w-2 h-px bg-[#C9A45C] transition-all duration-300" />
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info - Enhanced */}
          <div>
            <h4 className="font-semibold mb-6 text-white text-lg flex items-center gap-2">
              <div className="w-1 h-6 bg-[#C9A45C] rounded-full" />
              Contact
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 group">
                <div className="w-8 h-8 rounded-lg bg-[#C9A45C]/10 border border-[#C9A45C]/20 flex items-center justify-center flex-shrink-0 group-hover:bg-[#C9A45C]/20 transition-colors">
                  <MapPin className="w-4 h-4 text-[#C9A45C]" />
                </div>
                <div>
                  <p className="text-white/90 text-sm font-medium">Location</p>
                  <p className="text-white/60 text-xs mt-0.5">Harare, Zimbabwe</p>
                </div>
              </li>
              <li className="flex items-start gap-3 group">
                <div className="w-8 h-8 rounded-lg bg-[#C9A45C]/10 border border-[#C9A45C]/20 flex items-center justify-center flex-shrink-0 group-hover:bg-[#C9A45C]/20 transition-colors">
                  <Phone className="w-4 h-4 text-[#C9A45C]" />
                </div>
                <div>
                  <p className="text-white/90 text-sm font-medium">Phone</p>
                  <a
                    href="tel:+263787718449"
                    className="text-white/60 hover:text-[#C9A45C] transition-colors text-xs mt-0.5 block"
                  >
                    +263 78 771 8449
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3 group">
                <div className="w-8 h-8 rounded-lg bg-[#C9A45C]/10 border border-[#C9A45C]/20 flex items-center justify-center flex-shrink-0 group-hover:bg-[#C9A45C]/20 transition-colors">
                  <Mail className="w-4 h-4 text-[#C9A45C]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-white/90 text-sm font-medium">Email</p>
                  <a
                    href="mailto:reservations@villaprince.com"
                    className="text-white/60 hover:text-[#C9A45C] transition-colors text-xs mt-0.5 block break-all"
                  >
                    reservations@villaprince.com
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Social & Newsletter - Premium */}
          <div>
            <h4 className="font-semibold mb-6 text-white text-lg flex items-center gap-2">
              <div className="w-1 h-6 bg-[#C9A45C] rounded-full" />
              Stay Connected
            </h4>
            
            {/* Social Icons - Premium */}
            <div className="flex gap-3 mb-8">
              {[
                { icon: Facebook, href: '#', label: 'Facebook' },
                { icon: Instagram, href: '#', label: 'Instagram' },
                { icon: Twitter, href: '#', label: 'Twitter' },
                { icon: Linkedin, href: '#', label: 'LinkedIn' },
              ].map((social, index) => {
                const Icon = social.icon;
                return (
                  <a
                    key={index}
                    href={social.href}
                    aria-label={social.label}
                    className="w-10 h-10 rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center justify-center hover:bg-[#C9A45C] hover:border-[#C9A45C] transition-all group"
                  >
                    <Icon className="w-4 h-4 text-white/70 group-hover:text-white transition-colors" />
                  </a>
                );
              })}
            </div>

            {/* Newsletter - Premium */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-4">
              <p className="text-white/90 text-sm font-medium mb-3">Newsletter</p>
              <p className="text-white/60 text-xs mb-4">Get exclusive offers & updates</p>
              <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
                <input
                  type="email"
                  placeholder="Your email"
                  className="w-full px-4 py-2.5 bg-white/5 border border-white/20 text-white text-sm placeholder:text-white/40 focus:border-[#C9A45C] focus:outline-none focus:ring-2 focus:ring-[#C9A45C]/20 transition-all rounded-xl"
                />
                <button
                  className="w-full px-4 py-2.5 bg-gradient-to-r from-[#C9A45C] to-[#B8934D] text-white font-semibold text-sm hover:shadow-lg hover:shadow-[#C9A45C]/20 transition-all rounded-xl"
                >
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom Bar - Premium */}
        <div
          className="pt-8 border-t border-white/10"
        >
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Copyright */}
            <div className="flex items-center gap-2 text-white/60 text-sm order-2 sm:order-1">
              <p>© {currentYear} Villa Prince.</p>
              <span className="hidden sm:inline">•</span>
              <p className="flex items-center gap-1">
                Crafted with <Heart className="w-3 h-3 text-red-400 fill-red-400" /> in Harare
              </p>
            </div>

            {/* Legal Links */}
            <div className="flex items-center gap-6 order-1 sm:order-2">
              <a
                href="#"
                className="text-white/60 hover:text-[#C9A45C] transition-colors text-sm"
              >
                Privacy Policy
              </a>
              <a
                href="#"
                className="text-white/60 hover:text-[#C9A45C] transition-colors text-sm"
              >
                Terms of Service
              </a>
              {/* Discreet Admin Link */}
              <a
                href="?admin=1#/villa-admin"
                className="text-white/40 hover:text-white/70 transition-colors text-xs opacity-50 hover:opacity-100"
                title="Staff Access"
              >
                •
              </a>
            </div>
          </div>

          {/* Powered By Badge */}
          <div className="mt-6 text-center">
            <p className="text-white/40 text-xs flex items-center justify-center gap-2">
              <Shield className="w-3 h-3" />
              Secured payments powered by Paynow Zimbabwe
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}