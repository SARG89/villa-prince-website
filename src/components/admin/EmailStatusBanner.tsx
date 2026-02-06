import * as React from "react";
import { CheckCircle2, AlertCircle, ExternalLink, Mail } from 'lucide-react';

export function EmailStatusBanner() {
  // In production, you might check if emails are actually configured
  // For now, we'll show setup instructions
  
  return (
    <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6 mb-6">
      <div className="flex items-start gap-4">
        <div className="bg-blue-100 rounded-full p-3">
          <Mail className="w-6 h-6 text-blue-600" />
        </div>
        
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-charcoal mb-2">
            📧 Email Notifications
          </h3>
          <p className="text-warm-grey mb-4">
            Automatically send booking confirmations, payment receipts, and reminders to guests.
          </p>
          
          <div className="bg-white rounded-xl p-4 mb-4">
            <h4 className="font-semibold text-charcoal mb-2">Quick Setup (5 minutes):</h4>
            <ol className="text-sm text-warm-grey space-y-2 list-decimal list-inside">
              <li>Sign up at <a href="https://resend.com" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">Resend.com</a> (free for 100 emails/day)</li>
              <li>Get your API key from dashboard</li>
              <li>Add to Supabase environment variables:
                <ul className="ml-6 mt-1 space-y-1">
                  <li className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">RESEND_API_KEY</li>
                  <li className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">VILLA_ADMIN_EMAIL</li>
                </ul>
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/EMAIL_SETUP_GUIDE.md"
              target="_blank"
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors text-sm"
            >
              <span>View Setup Guide</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            
            <a
              href="https://resend.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-white text-blue-600 border-2 border-blue-200 px-4 py-2 rounded-xl hover:bg-blue-50 transition-colors text-sm"
            >
              <span>Sign Up at Resend</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          <div className="mt-4 pt-4 border-t border-blue-200">
            <p className="text-sm text-warm-grey">
              <strong>What guests will receive:</strong>
            </p>
            <div className="grid md:grid-cols-2 gap-2 mt-2 text-sm text-warm-grey">
              <div>✓ Booking confirmation email</div>
              <div>✓ Payment receipt</div>
              <div>✓ Pre-check-in reminder (48hrs before)</div>
              <div>✓ Admin booking notifications</div>
            </div>
          </div>

          <p className="text-xs text-warm-grey mt-4">
            <strong>Note:</strong> Without email setup, bookings still work perfectly - guests just won't receive automated emails.
          </p>
        </div>
      </div>
    </div>
  );
}