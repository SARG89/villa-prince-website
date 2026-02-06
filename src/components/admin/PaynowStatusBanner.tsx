import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import
import { CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

export function PaynowStatusBanner() {
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkPaynowConfiguration();
  }, []);

  const checkPaynowConfiguration = async () => {
    // We can't directly check env vars from frontend, but we can infer from a test call
    // For simplicity, we'll just show the banner with instructions
    setChecking(false);
    
    // In a real implementation, you could make a test API call to check config
    // For now, we assume it needs setup
    setIsConfigured(false);
  };

  if (checking) {
    return null;
  }

  if (isConfigured === false) {
    return (
      <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-6 mb-6">
        <div className="flex items-start gap-4">
          <div className="bg-amber-100 rounded-full p-3">
            <AlertCircle className="w-6 h-6 text-amber-600" />
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-charcoal mb-2">
              Paynow Payment Setup Required
            </h3>
            <p className="text-warm-grey mb-4">
              To accept EcoCash, OneMoney, and card payments, you need to configure your Paynow credentials.
            </p>
            
            <div className="bg-white rounded-xl p-4 mb-4">
              <h4 className="font-semibold text-charcoal mb-2">Quick Setup:</h4>
              <ol className="text-sm text-warm-grey space-y-2 list-decimal list-inside">
                <li>Register at <a href="https://www.paynow.co.zw" target="_blank" rel="noopener noreferrer" className="text-gold hover:underline">paynow.co.zw</a></li>
                <li>Get your Integration ID and Key from Paynow dashboard</li>
                <li>Add them as environment variables in Supabase:
                  <ul className="ml-6 mt-1 space-y-1">
                    <li className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">PAYNOW_INTEGRATION_ID</li>
                    <li className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">PAYNOW_INTEGRATION_KEY</li>
                  </ul>
                </li>
              </ol>
            </div>

            <a
              href="/PAYNOW_SETUP_GUIDE.md"
              target="_blank"
              className="inline-flex items-center gap-2 bg-gold text-white px-4 py-2 rounded-xl hover:bg-gold/90 transition-colors text-sm"
            >
              <span>View Full Setup Guide</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <p className="text-xs text-warm-grey mt-4">
              <strong>Note:</strong> Until configured, guests can still book rooms and pay at the property.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-4 mb-6">
      <div className="flex items-center gap-3">
        <div className="bg-green-100 rounded-full p-2">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <h4 className="font-semibold text-charcoal">Paynow Payment Active</h4>
          <p className="text-sm text-warm-grey">Guests can pay with EcoCash, OneMoney, and cards</p>
        </div>
      </div>
    </div>
  );
}