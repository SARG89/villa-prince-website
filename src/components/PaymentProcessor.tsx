import * as React from "react";
import { useState, useEffect } from "react"; // ✅ FIGMA-SAFE: Direct import

import { Loader2, CheckCircle2, XCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { projectId, publicAnonKey } from '../utils/supabase/info';

type PaymentStatus = 'idle' | 'processing' | 'redirecting' | 'polling' | 'success' | 'failed';

interface PaymentProcessorProps {
  bookingId: string;
  amount: number;
  method: 'ecocash' | 'onemoney' | 'card' | 'cash';
  phone?: string;
  onSuccess: () => void;
  onError: (error: string) => void;
}

export function PaymentProcessor({
  bookingId,
  amount,
  method,
  phone,
  onSuccess,
  onError,
}: PaymentProcessorProps) {
  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [message, setMessage] = useState('');
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  const [pollUrl, setPollUrl] = useState<string | null>(null);
  const [instructions, setInstructions] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'idle') {
      initiatePayment();
    }
  }, [status]);

  useEffect(() => {
    if (status === 'polling' && pollUrl) {
      const interval = setInterval(() => {
        checkPaymentStatus();
      }, 3000); // Poll every 3 seconds

      return () => clearInterval(interval);
    }
  }, [status, pollUrl]);

  const initiatePayment = async () => {
    if (method === 'cash') {
      // Skip payment processing for cash
      setStatus('success');
      setMessage('Booking confirmed! Pay cash upon arrival.');
      setTimeout(() => onSuccess(), 1500);
      return;
    }

    try {
      setStatus('processing');
      setMessage('Initiating payment...');

      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/payment/initiate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            bookingId,
            method,
            phone,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        setPollUrl(data.pollUrl);

        if (method === 'ecocash' || method === 'onemoney') {
          // Mobile money - show instructions and poll
          setStatus('polling');
          setMessage(data.instructions || `Check your ${method === 'ecocash' ? 'EcoCash' : 'OneMoney'} phone for payment prompt`);
          setInstructions(data.instructions);
        } else if (method === 'card' && data.redirectUrl) {
          // Card payment - redirect
          setStatus('redirecting');
          setMessage('Redirecting to secure payment page...');
          setRedirectUrl(data.redirectUrl);
          
          // Auto-redirect after 2 seconds
          setTimeout(() => {
            window.location.href = data.redirectUrl;
          }, 2000);
        }
      } else {
        if (data.errorType === 'configuration') {
          setStatus('failed');
          setMessage('Payment system is being configured. Please choose "Pay at Property" for now, or contact Villa Prince directly.');
        } else {
          setStatus('failed');
          setMessage(data.error || 'Payment initiation failed');
          onError(data.error || 'Payment initiation failed');
        }
      }
    } catch (error: any) {
      console.error('Payment initiation error:', error);
      setStatus('failed');
      setMessage(error.message || 'Failed to initiate payment');
      onError(error.message || 'Failed to initiate payment');
    }
  };

  const checkPaymentStatus = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-f4a8a6e8/villa/payment/status/${bookingId}`,
        {
          headers: {
            Authorization: `Bearer ${publicAnonKey}`,
          },
        }
      );

      const data = await response.json();

      if (data.success && data.paid) {
        setStatus('success');
        setMessage('Payment successful! Your booking is confirmed.');
        setTimeout(() => onSuccess(), 2000);
      } else if (data.status === 'cancelled' || data.status === 'failed') {
        setStatus('failed');
        setMessage('Payment was cancelled or failed. Please try again.');
        onError('Payment failed');
      }
      // Otherwise keep polling
    } catch (error) {
      console.error('Status check error:', error);
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'processing':
      case 'polling':
      case 'redirecting':
        return <Loader2 className="w-16 h-16 text-gold animate-spin" />;
      case 'success':
        return <CheckCircle2 className="w-16 h-16 text-green-500" />;
      case 'failed':
        return <XCircle className="w-16 h-16 text-red-500" />;
      default:
        return <AlertCircle className="w-16 h-16 text-warm-grey" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'failed':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-ivory border-gold/20';
    }
  };

  return (
    <div className={`rounded-2xl border-2 p-8 ${getStatusColor()} transition-all duration-300`}>
      <div className="flex flex-col items-center text-center space-y-4">
        {getStatusIcon()}

        <div>
          <h3 className="text-2xl font-cormorant font-semibold text-charcoal mb-2">
            {status === 'processing' && 'Processing Payment'}
            {status === 'redirecting' && 'Redirecting...'}
            {status === 'polling' && 'Waiting for Payment'}
            {status === 'success' && 'Payment Successful!'}
            {status === 'failed' && 'Payment Failed'}
          </h3>

          <p className="text-warm-grey">{message}</p>
        </div>

        {/* Mobile money instructions */}
        {status === 'polling' && (
          <div className="bg-white rounded-xl p-6 max-w-md w-full space-y-4">
            <div className="space-y-2 text-left">
              <h4 className="font-semibold text-charcoal">Payment Instructions:</h4>
              <ol className="text-sm text-warm-grey space-y-2 list-decimal list-inside">
                <li>Check your phone for a payment prompt from {method === 'ecocash' ? 'EcoCash' : 'OneMoney'}</li>
                <li>Enter your PIN to approve the payment</li>
                <li>You'll receive a confirmation SMS</li>
                <li>This page will update automatically</li>
              </ol>
            </div>

            <div className="bg-gold/10 rounded-lg p-4">
              <div className="text-sm">
                <div className="font-semibold text-charcoal">Amount:</div>
                <div className="text-2xl font-cormorant text-gold">${amount.toFixed(2)}</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs text-warm-grey">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Checking payment status...</span>
            </div>
          </div>
        )}

        {/* Card redirect message */}
        {status === 'redirecting' && redirectUrl && (
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <p className="text-sm text-warm-grey mb-4">
              You will be redirected to the secure Paynow payment page to complete your card payment.
            </p>
            <a
              href={redirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gold text-white px-6 py-3 rounded-xl hover:bg-gold/90 transition-colors"
            >
              <span>Continue to Payment</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* Success message */}
        {status === 'success' && (
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <p className="text-sm text-warm-grey">
              Your booking has been confirmed and you will receive a confirmation email shortly.
            </p>
          </div>
        )}

        {/* Error message */}
        {status === 'failed' && (
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <p className="text-sm text-red-600 mb-4">
              {message}
            </p>
            <button
              onClick={() => {
                setStatus('idle');
                setMessage('');
              }}
              className="bg-gold text-white px-6 py-3 rounded-xl hover:bg-gold/90 transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}