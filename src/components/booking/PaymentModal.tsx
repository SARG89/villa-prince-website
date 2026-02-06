import * as React from "react";
import { useState } from "react"; // ✅ FIGMA-SAFE: Direct import

import { X, CreditCard, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { PaymentMethodSelector } from '../PaymentMethodSelector';
import { PaymentProcessor } from '../PaymentProcessor';
import { Portal } from '../ui/Portal';

interface PaymentModalProps {
  open: boolean;
  bookingId: string;
  totalAmount: number;
  bookingSummary: {
    roomName: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    guests: number;
  };
  onClose: () => void;
  onSuccess: (bookingId: string) => void;
}

export function PaymentModal({
  open,
  bookingId,
  totalAmount,
  bookingSummary,
  onClose,
  onSuccess,
}: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'ecocash' | 'onemoney' | 'card' | 'cash' | null>(null);
  const [paymentPhone, setPaymentPhone] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [error, setError] = useState('');

  const handlePaymentSuccess = () => {
    console.log('✅ Payment successful!');
    onSuccess(bookingId);
  };

  const handlePaymentError = (errorMsg: string) => {
    console.error('❌ Payment failed:', errorMsg);
    setError(errorMsg);
    setProcessingPayment(false);
  };

  const handlePayNow = () => {
    if (!paymentMethod) {
      setError('Please select a payment method');
      return;
    }
    if ((paymentMethod === 'ecocash' || paymentMethod === 'onemoney') && !paymentPhone) {
      setError('Please enter your mobile number');
      return;
    }
    setProcessingPayment(true);
    setError('');
  };

  if (!open) return null;

  return (
    <Portal>
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
        onClick={onClose}
        style={{ zoom: 1.33333 }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[var(--teal)] to-[var(--teal-dark)] px-6 py-4 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-serif text-white">Complete Payment</h2>
                <p className="text-white/80 text-sm">Secure your reservation</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors"
              aria-label="Close payment modal"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6 overflow-y-auto flex-1" style={{ zoom: 0.55 }}>
            {/* Booking Summary */}
            <div className="bg-gradient-to-br from-[var(--ivory)] to-white p-6 rounded-xl border border-[var(--gold)]/30 shadow-sm">
              <h3 className="font-serif text-lg text-[var(--charcoal)] mb-4 flex items-center gap-2">
                <Check className="w-5 h-5 text-[var(--gold)]" />
                Booking Summary
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--gray-text)]">Room</span>
                  <span className="text-[var(--charcoal)] font-medium">{bookingSummary.roomName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--gray-text)]">Check-in</span>
                  <span className="text-[var(--charcoal)] font-medium">
                    {new Date(bookingSummary.checkIn).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--gray-text)]">Check-out</span>
                  <span className="text-[var(--charcoal)] font-medium">
                    {new Date(bookingSummary.checkOut).toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--gray-text)]">Duration</span>
                  <span className="text-[var(--charcoal)] font-medium">
                    {bookingSummary.nights} {bookingSummary.nights === 1 ? 'night' : 'nights'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--gray-text)]">Guests</span>
                  <span className="text-[var(--charcoal)] font-medium">
                    {bookingSummary.guests} {bookingSummary.guests === 1 ? 'guest' : 'guests'}
                  </span>
                </div>
                <div className="border-t border-[var(--gold)]/20 pt-3 flex justify-between items-center">
                  <span className="font-semibold text-[var(--charcoal)] text-base">Total Amount</span>
                  <span className="text-3xl font-serif text-[var(--gold)]">${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Payment Form */}
            {!processingPayment ? (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-lg text-[var(--charcoal)] mb-4">Select Payment Method</h3>
                  <PaymentMethodSelector
                    selectedMethod={paymentMethod}
                    onMethodSelect={setPaymentMethod}
                    onPhoneChange={setPaymentPhone}
                    phone={paymentPhone}
                    totalAmount={totalAmount}
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm">
                    {error}
                  </div>
                )}

                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={processingPayment}
                    className="flex-1 border-2 border-gray-300 text-[#2A2A2A] py-4 rounded-xl hover:bg-gray-50 transition-all disabled:opacity-50 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handlePayNow}
                    disabled={!paymentMethod || processingPayment}
                    className="flex-1 bg-gradient-to-r from-[var(--gold)] to-[var(--gold-dark)] text-white py-4 rounded-xl hover:from-[var(--gold-dark)] hover:to-[var(--gold)] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-semibold shadow-lg"
                  >
                    <Check className="w-5 h-5" />
                    <span>Pay ${totalAmount.toFixed(2)}</span>
                  </button>
                </div>
              </div>
            ) : (
              <PaymentProcessor
                bookingId={bookingId}
                amount={totalAmount}
                method={paymentMethod!}
                phone={paymentPhone}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
              />
            )}
          </div>
        </motion.div>
      </div>
    </Portal>
  );
}