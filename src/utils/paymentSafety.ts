/**
 * Payment Flow Safety - Prevents payment bugs
 * 
 * Critical checks before processing payments.
 * These prevent the most expensive bugs (double charges, lost payments).
 */

export interface PaymentData {
  bookingId: string;
  amount: number;
  currency: 'USD' | 'ZWL';
  guestEmail: string;
  guestPhone: string;
}

export interface PaymentValidationError {
  field: string;
  message: string;
}

/**
 * Validates payment data before sending to Paynow
 */
export function validatePayment(data: PaymentData): PaymentValidationError[] {
  const errors: PaymentValidationError[] = [];

  // Booking ID check
  if (!data.bookingId || data.bookingId.trim() === '') {
    errors.push({
      field: 'bookingId',
      message: 'Booking ID is required',
    });
  }

  // Amount validation
  if (!data.amount || typeof data.amount !== 'number') {
    errors.push({
      field: 'amount',
      message: 'Payment amount is required',
    });
  } else {
    // Must be positive
    if (data.amount <= 0) {
      errors.push({
        field: 'amount',
        message: 'Payment amount must be greater than 0',
      });
    }
    
    // Reasonable maximum (prevent typos like $10,000 instead of $100)
    if (data.amount > 10000) {
      errors.push({
        field: 'amount',
        message: 'Payment amount seems too high - please verify',
      });
    }
    
    // Minimum amount (e.g., $10)
    if (data.amount < 10) {
      errors.push({
        field: 'amount',
        message: 'Minimum payment amount is $10',
      });
    }
  }

  // Currency validation
  if (!data.currency || !['USD', 'ZWL'].includes(data.currency)) {
    errors.push({
      field: 'currency',
      message: 'Currency must be USD or ZWL',
    });
  }

  // Email validation
  if (!data.guestEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.guestEmail)) {
    errors.push({
      field: 'guestEmail',
      message: 'Valid email is required for payment receipt',
    });
  }

  // Phone validation
  if (!data.guestPhone || data.guestPhone.trim() === '') {
    errors.push({
      field: 'guestPhone',
      message: 'Phone number is required for payment notifications',
    });
  }

  return errors;
}

/**
 * Prevent double payment processing
 * Uses a simple in-memory cache to prevent rapid duplicate payments
 */
const processingPayments = new Set<string>();

export function isPaymentInProgress(bookingId: string): boolean {
  return processingPayments.has(bookingId);
}

export function markPaymentInProgress(bookingId: string): void {
  processingPayments.add(bookingId);
  
  // Auto-cleanup after 5 minutes (in case of crash)
  setTimeout(() => {
    processingPayments.delete(bookingId);
  }, 5 * 60 * 1000);
}

export function markPaymentComplete(bookingId: string): void {
  processingPayments.delete(bookingId);
}

/**
 * Safe payment processing wrapper
 * 
 * Example usage:
 * 
 * const handlePayment = async () => {
 *   const result = await safeProcessPayment({
 *     bookingId: booking.id,
 *     amount: booking.totalAmount,
 *     currency: 'USD',
 *     guestEmail: booking.guest.email,
 *     guestPhone: booking.guest.phone,
 *   });
 *   
 *   if (result.success) {
 *     toast.success('Payment initiated');
 *     // Redirect to Paynow
 *     window.location.href = result.paymentUrl;
 *   } else {
 *     toast.error('Payment failed', result.error);
 *   }
 * };
 */
export async function safeProcessPayment(
  data: PaymentData,
  processPaymentFn: (data: PaymentData) => Promise<any>
): Promise<{ success: boolean; error?: string; paymentUrl?: string }> {
  
  // 1. Validate input data
  const validationErrors = validatePayment(data);
  if (validationErrors.length > 0) {
    const errorMessage = validationErrors.map(e => e.message).join(', ');
    console.error('❌ Payment validation failed:', validationErrors);
    return { success: false, error: errorMessage };
  }

  // 2. Check for duplicate payment
  if (isPaymentInProgress(data.bookingId)) {
    console.warn('⚠️ Payment already in progress for booking:', data.bookingId);
    return { 
      success: false, 
      error: 'Payment already in progress. Please wait.' 
    };
  }

  // 3. Mark payment as in progress
  markPaymentInProgress(data.bookingId);

  try {
    // 4. Process payment
    console.log('🔵 Processing payment:', {
      bookingId: data.bookingId,
      amount: data.amount,
      currency: data.currency,
    });

    const result = await processPaymentFn(data);

    console.log('✅ Payment initiated successfully:', result);

    // 5. Return success
    return {
      success: true,
      paymentUrl: result.redirectUrl || result.paymentUrl,
    };

  } catch (error: any) {
    console.error('❌ Payment processing failed:', error);

    // Handle specific error types
    if (error.message?.includes('timeout')) {
      return {
        success: false,
        error: 'Payment service timeout. Please try again in a moment.',
      };
    }

    if (error.message?.includes('network')) {
      return {
        success: false,
        error: 'Network error. Please check your connection and try again.',
      };
    }

    // Generic error
    return {
      success: false,
      error: error.message || 'Payment processing failed. Please try again.',
    };

  } finally {
    // 6. Always cleanup (after delay to prevent rapid retries)
    setTimeout(() => {
      markPaymentComplete(data.bookingId);
    }, 3000); // 3 second delay before allowing retry
  }
}

/**
 * Payment amount formatting and validation
 */
export function formatPaymentAmount(amount: number, currency: 'USD' | 'ZWL'): string {
  if (currency === 'USD') {
    return `$${amount.toFixed(2)}`;
  } else {
    return `ZWL ${amount.toFixed(2)}`;
  }
}

/**
 * Convert amount between currencies (if needed)
 */
export function convertCurrency(
  amount: number,
  fromCurrency: 'USD' | 'ZWL',
  toCurrency: 'USD' | 'ZWL',
  exchangeRate: number = 1000 // ZWL per USD (update regularly!)
): number {
  if (fromCurrency === toCurrency) return amount;
  
  if (fromCurrency === 'USD' && toCurrency === 'ZWL') {
    return amount * exchangeRate;
  }
  
  if (fromCurrency === 'ZWL' && toCurrency === 'USD') {
    return amount / exchangeRate;
  }
  
  return amount;
}

/**
 * Check if payment amount matches booking total
 * Prevents mismatch bugs
 */
export function verifyPaymentAmount(
  paymentAmount: number,
  bookingTotal: number,
  tolerance: number = 0.01 // Allow 1 cent difference for rounding
): boolean {
  return Math.abs(paymentAmount - bookingTotal) <= tolerance;
}

/**
 * Log payment attempt for auditing
 * Important for tracking payment issues
 */
export async function logPaymentAttempt(data: {
  bookingId: string;
  amount: number;
  currency: string;
  status: 'initiated' | 'success' | 'failed';
  error?: string;
}): Promise<void> {
  try {
    await fetch('/api/log-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
      }),
    });
  } catch (error) {
    // Don't let logging errors break payment flow
    console.warn('Failed to log payment attempt:', error);
  }
}
