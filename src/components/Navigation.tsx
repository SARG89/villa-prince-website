import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import

import { Menu, X, Calendar, Phone, Mail, MapPin, ChevronDown, Home, Bed, Coffee, MapPinned, MessageSquare, Users, LayoutGrid, LogIn } from 'lucide-react';
import { individualRooms } from '../utils/individualRoomsData';

interface NavigationProps {
  onBookNow: () => void;
  currentPage: { type: 'home' | 'room' | 'individual-room' | 'compare' | 'my-bookings' | 'confirmation' | 'floor-plan' | 'contact', slug?: string };
  onNavigateHome: () => void;
  onNavigateToCompare: () => void;
  onNavigateToMyBookings?: () => void;
  onShowFloorPlan?: () => void;
  onNavigateToIndividualRoom?: (wingId: string, roomNumber: number) => void;
  onMenuOpenChange?: (isOpen: boolean) => void; // ✅ NEW: Callback to notify when menu opens/closes
}

export function Navigation({ onBookNow, currentPage, onNavigateHome, onNavigateToCompare, onNavigateToMyBookings, onShowFloorPlan, onNavigateToIndividualRoom, onMenuOpenChange }: NavigationProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showRoomsDropdown, setShowRoomsDropdown] = useState(false);
  const [mobileRoomsExpanded, setMobileRoomsExpanded] = useState(false); // ✅ NEW: Track mobile rooms dropdown state
  const dropdownTimerRef = React.useRef<number | null>(null);

  // Check if we're on a non-home page that needs solid background nav
  const isNonHomePage = currentPage.type !== 'home';
  
  // ✅ NEW: Notify parent when menu state changes
  React.useEffect(() => {
    onMenuOpenChange?.(isMenuOpen);
  }, [isMenuOpen, onMenuOpenChange]);
  
  // ✅ NEW: Reset mobile rooms expanded when menu closes
  React.useEffect(() => {
    if (!isMenuOpen) {
      setMobileRoomsExpanded(false);
    }
  }, [isMenuOpen]);

  // Group rooms by wing for the dropdown
  const roomsByWing = {
    nancy: individualRooms.filter(r => r.wingId === 'nancy'),
    nicole: individualRooms.filter(r => r.wingId === 'nicole'),
    natalie: individualRooms.filter(r => r.wingId === 'natalie'),
    noreen: individualRooms.filter(r => r.wingId === 'noreen'),
  };

  // Clean up timer on unmount
  React.useEffect(() => {
    return () => {
      if (dropdownTimerRef.current) {
        clearTimeout(dropdownTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleDropdownMouseEnter = () => {
    if (dropdownTimerRef.current) {
      clearTimeout(dropdownTimerRef.current);
      dropdownTimerRef.current = null;
    }
    setShowRoomsDropdown(true);
  };

  const handleDropdownMouseLeave = () => {
    // Delay closing by 200ms to prevent accidental closes during scrolling
    dropdownTimerRef.current = window.setTimeout(() => {
      setShowRoomsDropdown(false);
    }, 200);
  };

  const navLinks = [
    { label: 'Home', href: '#' },
    { label: 'Rooms', href: '#rooms' },
    { label: 'Compare', href: '#/compare', action: () => onNavigateToCompare() },
    { label: 'Floor Plan', href: '#/floor-plan', action: () => onShowFloorPlan?.() },
    { label: 'Amenities', href: '#amenities' },
    { label: 'My Bookings', href: '#/my-bookings', action: () => onNavigateToMyBookings?.() },
    { label: 'Contact', href: '#/contact', action: () => window.location.hash = '/contact' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, action?: () => void) => {
    e.preventDefault();
    
    // Handle special routes with actions
    if (action) {
      action();
      setIsMenuOpen(false);
      return;
    }
    
    // If we're on a room detail page, navigate to home first
    if (currentPage.type !== 'home') {
      onNavigateHome();
      // Wait for navigation to complete, then scroll
      setTimeout(() => {
        const element = href === '#' ? null : document.querySelector(href);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 100);
    } else {
      // Already on home page, just scroll
      const element = href === '#' ? null : document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    
    setIsMenuOpen(false);
  };

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (currentPage.type !== 'home') {
      onNavigateHome();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b border-[#C9A45C] ${
          isScrolled || isNonHomePage
            ? 'bg-gradient-to-r from-[#0E2F2B] via-[#0A2420] to-[#0E2F2B] shadow-luxury py-4'
            : 'bg-transparent py-6'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <a href="#" onClick={handleLogoClick} className="flex items-center">
              <div className={`text-3xl md:text-4xl font-serif tracking-wide transition-colors font-light ${
                isScrolled || isNonHomePage ? 'text-white' : 'text-white drop-shadow-lg'
              }`}>
                Villa <span className="text-[#C9A45C] font-normal">Prince</span>
              </div>
            </a>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-8">
              {navLinks.map((link) => {
                // Special handling for Rooms link with dropdown
                if (link.label === 'Rooms') {
                  return (
                    <div
                      key={link.href}
                      className="relative"
                      onMouseEnter={handleDropdownMouseEnter}
                      onMouseLeave={handleDropdownMouseLeave}
                    >
                      <a
                        href={link.href}
                        onClick={(e) => handleNavClick(e, link.href, link.action)}
                        className={`text-sm font-medium tracking-wide transition-colors flex items-center gap-1 ${
                          isScrolled || isNonHomePage
                            ? 'text-white hover:text-[var(--gold)]'
                            : 'text-white hover:text-[var(--gold-light)]'
                        }`}
                      >
                        {link.label}
                        <ChevronDown className={`w-4 h-4 transition-transform ${showRoomsDropdown ? 'rotate-180' : ''}`} />
                      </a>

                      {/* Dropdown Menu */}
                      {showRoomsDropdown && (
                        <div
                          className="absolute top-full left-0 mt-2 w-80 bg-white rounded-xl shadow-2xl overflow-hidden border border-gray-100"
                        >
                          <div className="max-h-[70vh] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-[#C9A45C] scrollbar-track-gray-100">
                            {/* Nancy Wing */}
                            <div className="mb-1">
                              <div className="px-3 py-1.5 text-xs font-semibold text-emerald uppercase tracking-wide bg-emerald/5 rounded-lg">
                                Nancy Wing - From $32/night
                              </div>
                              {roomsByWing.nancy.map((room) => (
                                <button
                                  key={`${room.wingId}-${room.roomNumber}`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    
                                    if (onNavigateToIndividualRoom) {
                                      onNavigateToIndividualRoom(room.wingId, room.roomNumber);
                                    }
                                    setShowRoomsDropdown(false);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] rounded-lg transition-all duration-200 text-sm text-[#2A2A2A] hover:text-[#C9A45C] font-medium"
                                >
                                  {room.roomName}
                                </button>
                              ))}
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-gray-200 my-1.5"></div>

                            {/* Nicole Wing */}
                            <div className="mb-1">
                              <div className="px-3 py-1.5 text-xs font-semibold text-emerald uppercase tracking-wide bg-emerald/5 rounded-lg">
                                Nicole Wing - From $36/night
                              </div>
                              {roomsByWing.nicole.map((room) => (
                                <button
                                  key={`${room.wingId}-${room.roomNumber}`}
                                  onClick={() => {
                                    onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                    setShowRoomsDropdown(false);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] rounded-lg transition-all duration-200 text-sm text-[#2A2A2A] hover:text-[#C9A45C] font-medium"
                                >
                                  {room.roomName}
                                </button>
                              ))}
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-gray-200 my-1.5"></div>

                            {/* Natalie Wing */}
                            <div className="mb-1">
                              <div className="px-3 py-1.5 text-xs font-semibold text-emerald uppercase tracking-wide bg-emerald/5 rounded-lg">
                                Natalie Wing - Suite $34/night
                              </div>
                              {roomsByWing.natalie.map((room) => (
                                <button
                                  key={`${room.wingId}-${room.roomNumber}`}
                                  onClick={() => {
                                    onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                    setShowRoomsDropdown(false);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] rounded-lg transition-all duration-200 text-sm text-[#2A2A2A] hover:text-[#C9A45C] font-medium"
                                >
                                  {room.roomName}
                                </button>
                              ))}
                            </div>

                            {/* Divider */}
                            <div className="h-px bg-gray-200 my-1.5"></div>

                            {/* Noreen Wing */}
                            <div className="mb-1">
                              <div className="px-3 py-1.5 text-xs font-semibold text-emerald uppercase tracking-wide bg-emerald/5 rounded-lg">
                                Noreen Wing - From $45/night
                              </div>
                              {roomsByWing.noreen.map((room) => (
                                <button
                                  key={`${room.wingId}-${room.roomNumber}`}
                                  onClick={() => {
                                    onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                    setShowRoomsDropdown(false);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-[#FAF8F4] rounded-lg transition-all duration-200 text-sm text-[#2A2A2A] hover:text-[#C9A45C] font-medium"
                                >
                                  {room.roomName}
                                </button>
                              ))}
                            </div>

                            {/* View All Rooms Link */}
                            <div className="mt-1.5 pt-1.5 border-t border-gray-100">
                              <button
                                onClick={() => {
                                  if (currentPage.type !== 'home') {
                                    onNavigateHome();
                                    setTimeout(() => {
                                      const element = document.querySelector('#rooms');
                                      if (element) {
                                        element.scrollIntoView({ behavior: 'smooth' });
                                      }
                                    }, 100);
                                  } else {
                                    const element = document.querySelector('#rooms');
                                    if (element) {
                                      element.scrollIntoView({ behavior: 'smooth' });
                                    }
                                  }
                                  setShowRoomsDropdown(false);
                                }}
                                className="w-full text-center px-3 py-2 text-sm font-semibold text-[#C9A45C] hover:bg-[#C9A45C]/10 rounded-lg transition-all duration-200"
                              >
                                View All Rooms
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                // Regular nav links
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href, link.action)}
                    className={`text-sm font-medium tracking-wide transition-colors ${
                      isScrolled || isNonHomePage
                        ? 'text-white hover:text-[var(--gold)]'
                        : 'text-white hover:text-[var(--gold-light)]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>

            {/* CTA */}
            <div className="hidden lg:flex items-center space-x-6">
              <a
                href="tel:+263787718449"
                className={`flex items-center space-x-2 text-sm transition-colors ${
                  isScrolled || isNonHomePage
                    ? 'text-white hover:text-[var(--gold)]'
                    : 'text-white hover:text-[var(--gold-light)]'
                }`}
              >
                <Phone className="w-4 h-4" />
                <span>+263 78 771 8449</span>
              </a>
              <button
                onClick={onBookNow}
                className="px-6 py-2 bg-gradient-to-r from-[#0E2F2B] to-[#0A2420] text-white font-medium text-sm hover:from-[#12393A] hover:to-[#0E2F2B] transition-all duration-300 rounded-[10px] shadow-lg border border-[#C9A45C]/30"
              >
                Book Now
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`lg:hidden transition-colors p-2 -mr-2 touch-manipulation ${
                isScrolled || isNonHomePage ? 'text-white' : 'text-white'
              }`}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {isMenuOpen ? <X className="w-7 h-7" /> : <Menu className="w-7 h-7" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-white overflow-y-auto"
        >
          {/* ✅ FIX: Added overflow-y-auto for scrolling */}
          <div className="flex flex-col min-h-full py-20 px-6">
            {/* ✅ FIX: Changed to min-h-full with padding instead of justify-center */}
            {navLinks.map((link) => {
              // ✅ NEW: Special handling for Rooms link with expandable list
              if (link.label === 'Rooms') {
                return (
                  <div key={link.href} className="w-full">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setMobileRoomsExpanded(!mobileRoomsExpanded);
                      }}
                      className="flex items-center justify-center gap-2 w-full text-2xl font-serif text-[var(--charcoal)] hover:text-[var(--gold)] transition-colors py-4"
                    >
                      {link.label}
                      <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${mobileRoomsExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {/* ✅ NEW: Individual Rooms List for Mobile - Expandable */}
                    {mobileRoomsExpanded && (
                      <div className="pl-4 space-y-2 mb-4 animate-in slide-in-from-top-2 duration-300">
                        {/* Nancy Wing */}
                        <div className="mb-3">
                          <div className="text-xs font-semibold text-emerald uppercase tracking-wide mb-2 px-3">
                            Nancy Wing - From $32/night
                          </div>
                          {roomsByWing.nancy.map((room) => (
                            <button
                              key={`${room.wingId}-${room.roomNumber}`}
                              onClick={() => {
                                onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                setIsMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm text-[#2A2A2A] hover:text-[#C9A45C] hover:bg-[#FAF8F4] rounded-lg transition-all"
                            >
                              {room.roomName}
                            </button>
                          ))}
                        </div>

                        {/* Nicole Wing */}
                        <div className="mb-3">
                          <div className="text-xs font-semibold text-emerald uppercase tracking-wide mb-2 px-3">
                            Nicole Wing - From $36/night
                          </div>
                          {roomsByWing.nicole.map((room) => (
                            <button
                              key={`${room.wingId}-${room.roomNumber}`}
                              onClick={() => {
                                onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                setIsMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm text-[#2A2A2A] hover:text-[#C9A45C] hover:bg-[#FAF8F4] rounded-lg transition-all"
                            >
                              {room.roomName}
                            </button>
                          ))}
                        </div>

                        {/* Natalie Wing */}
                        <div className="mb-3">
                          <div className="text-xs font-semibold text-emerald uppercase tracking-wide mb-2 px-3">
                            Natalie Wing - Suite $34/night
                          </div>
                          {roomsByWing.natalie.map((room) => (
                            <button
                              key={`${room.wingId}-${room.roomNumber}`}
                              onClick={() => {
                                onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                setIsMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm text-[#2A2A2A] hover:text-[#C9A45C] hover:bg-[#FAF8F4] rounded-lg transition-all"
                            >
                              {room.roomName}
                            </button>
                          ))}
                        </div>

                        {/* Noreen Wing */}
                        <div className="mb-3">
                          <div className="text-xs font-semibold text-emerald uppercase tracking-wide mb-2 px-3">
                            Noreen Wing - From $45/night
                          </div>
                          {roomsByWing.noreen.map((room) => (
                            <button
                              key={`${room.wingId}-${room.roomNumber}`}
                              onClick={() => {
                                onNavigateToIndividualRoom?.(room.wingId, room.roomNumber);
                                setIsMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 text-sm text-[#2A2A2A] hover:text-[#C9A45C] hover:bg-[#FAF8F4] rounded-lg transition-all"
                            >
                              {room.roomName}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              // Regular nav links
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href, link.action)}
                  className="text-2xl font-serif text-[var(--charcoal)] hover:text-[var(--gold)] transition-colors py-4 text-center"
                >
                  {link.label}
                </a>
              );
            })}
            <button
              onClick={() => {
                onBookNow();
                setIsMenuOpen(false);
              }}
              className="px-10 py-3 bg-[var(--gold)] text-white font-medium text-lg hover:bg-[var(--gold-dark)] transition-all mt-8 rounded-lg"
            >
              Book Now
            </button>
          </div>
        </div>
      )}
    </>
  );
}