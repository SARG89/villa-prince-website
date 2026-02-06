/**
 * Paynow Payment Gateway Integration for Zimbabwe
 * 
 * Supports:
 * - EcoCash (mobile money - 95% market share in Zimbabwe)
 * - OneMoney (mobile money)
 * - Visa/Mastercard
 * - ZWL and USD currencies
 * 
 * Documentation: https://developers.paynow.co.zw
 */

import { createHash } from 'node:crypto';

interface PaynowConfig {
  integrationId: string;
  integrationKey: string;
  returnUrl: string;
  resultUrl: string;
}

interface PaymentData {
  reference: string;
  amount: number;
  email: string;
  phone?: string;
  additionalInfo: string;
}

interface PaynowResponse {
  success: boolean;
  pollUrl?: string;
  redirectUrl?: string;
  error?: string;
  hash?: string;
  instructions?: string;
}

/**
 * Initialize Paynow payment
 */
export async function initiatePaynowPayment(
  config: PaynowConfig,
  paymentData: PaymentData,
  method: 'ecocash' | 'onemoney' | 'card' = 'card'
): Promise<PaynowResponse> {
  try {
    const { integrationId, integrationKey, returnUrl, resultUrl } = config;
    const { reference, amount, email, phone, additionalInfo } = paymentData;

    // Build payment data
    const data: Record<string, string> = {
      resulturl: resultUrl,
      returnurl: returnUrl,
      reference: reference,
      amount: amount.toFixed(2),
      id: integrationId,
      additionalinfo: additionalInfo,
      authemail: email,
      status: 'Message',
    };

    // Add phone for mobile money payments
    if ((method === 'ecocash' || method === 'onemoney') && phone) {
      data.phone = phone;
    }

    // Generate hash for security
    const hash = generateHash(data, integrationKey);
    data.hash = hash;

    // Choose appropriate endpoint
    let endpoint = 'https://www.paynow.co.zw/interface/initiatetransaction';
    if (method === 'ecocash') {
      endpoint = 'https://www.paynow.co.zw/interface/remotetransaction';
      data.method = 'ecocash';
    } else if (method === 'onemoney') {
      endpoint = 'https://www.paynow.co.zw/interface/remotetransaction';
      data.method = 'onemoney';
    }

    console.log(`Initiating Paynow payment (${method}):`, { reference, amount, email });

    // Make request to Paynow
    const formBody = Object.keys(data)
      .map(key => encodeURIComponent(key) + '=' + encodeURIComponent(data[key]))
      .join('&');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formBody,
    });

    const responseText = await response.text();
    console.log('Paynow raw response:', responseText);

    // Parse Paynow response (they use custom format)
    const result = parsePaynowResponse(responseText);

    if (result.status?.toLowerCase() === 'ok') {
      return {
        success: true,
        pollUrl: result.pollurl,
        redirectUrl: result.browserurl || result.redirecturl,
        hash: result.hash,
        instructions: result.instructions,
      };
    } else {
      return {
        success: false,
        error: result.error || 'Payment initiation failed',
      };
    }
  } catch (error: any) {
    console.error('Paynow initiation error:', error);
    return {
      success: false,
      error: error.message || 'Failed to initiate payment',
    };
  }
}

/**
 * Check payment status by polling
 */
export async function checkPaymentStatus(pollUrl: string): Promise<{
  success: boolean;
  paid: boolean;
  status?: string;
  amount?: number;
  reference?: string;
  error?: string;
}> {
  try {
    console.log('Polling Paynow status:', pollUrl);

    const response = await fetch(pollUrl);
    const responseText = await response.text();
    console.log('Paynow status response:', responseText);

    const result = parsePaynowResponse(responseText);

    const paid = result.status?.toLowerCase() === 'paid';
    const status = result.status;

    return {
      success: true,
      paid,
      status,
      amount: result.amount ? parseFloat(result.amount) : undefined,
      reference: result.reference,
    };
  } catch (error: any) {
    console.error('Paynow status check error:', error);
    return {
      success: false,
      paid: false,
      error: error.message,
    };
  }
}

/**
 * Verify webhook/callback from Paynow
 */
export function verifyPaynowCallback(
  data: Record<string, string>,
  integrationKey: string
): boolean {
  const receivedHash = data.hash;
  if (!receivedHash) return false;

  const calculatedHash = generateHash(data, integrationKey);
  return receivedHash === calculatedHash;
}

/**
 * Generate SHA512 hash for Paynow security
 */
function generateHash(data: Record<string, string>, integrationKey: string): string {
  // Remove hash from data if it exists
  const { hash, ...dataWithoutHash } = data;

  // Sort keys and build values string
  const sortedKeys = Object.keys(dataWithoutHash).sort();
  const values = sortedKeys.map(key => dataWithoutHash[key]);

  // Add integration key
  values.push(integrationKey);

  // Join and hash
  const stringToHash = values.join('');
  const hash512 = createHash('sha512').update(stringToHash).digest('hex');

  return hash512.toUpperCase();
}

/**
 * Parse Paynow's custom response format
 * Format: key1=value1&key2=value2
 */
function parsePaynowResponse(responseText: string): Record<string, string> {
  const result: Record<string, string> = {};

  const pairs = responseText.split('&');
  for (const pair of pairs) {
    const [key, value] = pair.split('=');
    if (key && value) {
      result[key.toLowerCase()] = decodeURIComponent(value);
    }
  }

  return result;
}

/**
 * Format phone number for Zimbabwe mobile money
 * Expected format: 07XXXXXXXX or 2637XXXXXXXX
 */
export function formatZimbabwePhone(phone: string): string {
  // Remove all non-digits
  let cleaned = phone.replace(/\D/g, '');

  // Handle different formats
  if (cleaned.startsWith('263')) {
    // Already in international format
    return cleaned;
  } else if (cleaned.startsWith('0')) {
    // Local format - convert to international
    return '263' + cleaned.substring(1);
  } else if (cleaned.startsWith('7')) {
    // Missing leading 0
    return '263' + cleaned;
  }

  return cleaned;
}
