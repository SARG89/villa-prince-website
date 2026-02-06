import * as React from "react";
import { useState } from "react"; // ✅ FIGMA-SAFE: Direct import
import { Mail, Eye, Send } from 'lucide-react';

export function EmailPreview() {
  const [selectedTemplate, setSelectedTemplate] = useState<'confirmation' | 'receipt' | 'reminder'>('confirmation');

  const sampleData = {
    bookingId: '1734567890-abc123xyz',
    guestName: 'Sarah Mitchell',
    guestEmail: 'sarah.mitchell@example.com',
    roomName: 'Nancy Wing - Room 1',
    checkIn: '2026-02-15',
    checkOut: '2026-02-18',
    guests: 2,
    nights: 3,
    totalAmount: 135,
    paymentStatus: 'paid',
    paymentMethod: 'EcoCash',
    specialRequests: 'Early check-in if possible, vegetarian breakfast',
  };

  const templates = {
    confirmation: {
      name: 'Booking Confirmation',
      description: 'Sent immediately after booking',
      subject: `Booking Confirmed - Villa Prince (#${sampleData.bookingId.slice(0, 8).toUpperCase()})`,
    },
    receipt: {
      name: 'Payment Receipt',
      description: 'Sent when payment is confirmed',
      subject: `Payment Receipt - Villa Prince (#${sampleData.bookingId.slice(0, 8).toUpperCase()})`,
    },
    reminder: {
      name: 'Pre-Check-in Reminder',
      description: 'Sent 48 hours before arrival',
      subject: 'Your stay at Villa Prince is in 2 days! 🎉',
    },
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-warm-grey/20">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-blue-100 rounded-full p-3">
          <Mail className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h3 className="text-xl font-semibold text-charcoal">Email Preview</h3>
          <p className="text-sm text-warm-grey">See what your guests will receive</p>
        </div>
      </div>

      {/* Template Selector */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {Object.entries(templates).map(([key, template]) => (
          <button
            key={key}
            onClick={() => setSelectedTemplate(key as any)}
            className={`p-4 rounded-xl border-2 transition-all text-left ${
              selectedTemplate === key
                ? 'border-gold bg-ivory'
                : 'border-warm-grey/20 hover:border-gold/50'
            }`}
          >
            <h4 className="font-semibold text-charcoal mb-1">{template.name}</h4>
            <p className="text-xs text-warm-grey">{template.description}</p>
          </button>
        ))}
      </div>

      {/* Email Preview */}
      <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
        <div className="bg-white rounded-lg shadow-lg max-w-2xl mx-auto">
          {/* Email Header */}
          <div className="bg-gradient-to-br from-emerald to-emerald/90 p-8 text-center rounded-t-lg">
            <h1 className="text-3xl font-bold text-gold mb-2" style={{ fontFamily: 'Georgia, serif' }}>
              Villa Prince
            </h1>
            <p className="text-ivory text-sm">Luxury Bed & Breakfast • Harare, Zimbabwe</p>
          </div>

          {/* Email Content */}
          <div className="p-8">
            <div className="mb-4">
              <div className="text-xs text-warm-grey mb-2">Subject:</div>
              <div className="font-semibold text-charcoal">{templates[selectedTemplate].subject}</div>
            </div>

            <div className="h-px bg-gray-200 my-6"></div>

            {selectedTemplate === 'confirmation' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold text-emerald">Booking Confirmed! 🎉</h2>
                <p className="text-charcoal">Dear {sampleData.guestName},</p>
                <p className="text-charcoal">
                  Thank you for choosing Villa Prince! We're delighted to confirm your reservation.
                </p>

                <div className="bg-ivory rounded-lg p-4 space-y-2">
                  <h3 className="font-semibold text-emerald mb-3">Booking Details</h3>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Room</span>
                    <span className="font-semibold text-charcoal">{sampleData.roomName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Check-in</span>
                    <span className="font-semibold text-charcoal">Feb 15, 2026</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Check-out</span>
                    <span className="font-semibold text-charcoal">Feb 18, 2026</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Guests</span>
                    <span className="font-semibold text-charcoal">{sampleData.guests} guests</span>
                  </div>
                </div>

                <div className="bg-gold/10 rounded-lg p-4 flex justify-between items-center">
                  <span className="text-lg font-semibold text-charcoal">Total Amount</span>
                  <span className="text-3xl font-bold text-gold">${sampleData.totalAmount}</span>
                </div>
              </div>
            )}

            {selectedTemplate === 'receipt' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold text-emerald">Payment Receipt 💳</h2>
                <p className="text-charcoal">Dear {sampleData.guestName},</p>
                <p className="text-charcoal">
                  Thank you for your payment! This email confirms your successful transaction.
                </p>

                <div className="bg-ivory rounded-lg p-4 space-y-2">
                  <h3 className="font-semibold text-emerald mb-3">Payment Details</h3>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Payment Method</span>
                    <span className="font-semibold text-charcoal">{sampleData.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Status</span>
                    <span className="inline-flex items-center gap-1">
                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
                        ✓ PAID
                      </span>
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Booking Reference</span>
                    <span className="font-semibold text-charcoal">
                      #{sampleData.bookingId.slice(0, 8).toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="bg-gold/10 rounded-lg p-4 flex justify-between items-center">
                  <span className="text-lg font-semibold text-charcoal">Amount Paid</span>
                  <span className="text-3xl font-bold text-gold">${sampleData.totalAmount}</span>
                </div>
              </div>
            )}

            {selectedTemplate === 'reminder' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold text-emerald">Your Stay is Coming Up! 🎉</h2>
                <p className="text-charcoal">Dear {sampleData.guestName},</p>
                <p className="text-charcoal">
                  We're excited to welcome you to Villa Prince in just 2 days! Here's everything you need to
                  know for a smooth check-in.
                </p>

                <div className="bg-ivory rounded-lg p-4 space-y-2">
                  <h3 className="font-semibold text-emerald mb-3">Quick Reminder</h3>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Check-in Date</span>
                    <span className="font-semibold text-charcoal">Feb 15, 2026</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Check-in Time</span>
                    <span className="font-semibold text-charcoal">From 2:00 PM</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-warm-grey">Room</span>
                    <span className="font-semibold text-charcoal">{sampleData.roomName}</span>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <h4 className="font-semibold text-charcoal mb-2">Before You Arrive</h4>
                  <ul className="text-sm text-warm-grey space-y-1 list-disc list-inside">
                    <li>Have your booking reference ready</li>
                    <li>Bring valid ID or passport</li>
                    <li>Estimated travel time from airport: 30 minutes</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Email Footer */}
          <div className="bg-emerald text-ivory p-6 text-center text-sm rounded-b-lg">
            <p className="font-semibold mb-2">Villa Prince Bed & Breakfast</p>
            <p className="text-ivory/80">Harare, Zimbabwe</p>
            <p className="text-ivory/80 mt-2">info@villaprince.co.zw</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-warm-grey">
        <Eye className="w-4 h-4" />
        <span>This is a preview - actual emails will look similar</span>
      </div>
    </div>
  );
}