import crypto from 'node:crypto';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';

export interface StkPushRequest {
  amount: number;
  phoneNumber: string;
  accountReference: string;
  transactionDesc: string;
}

export interface StkPushResult {
  mode: 'live' | 'test';
  checkoutRequestId: string;
  merchantRequestId: string;
  customerMessage: string;
}

function normalizeMpesaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (/^07\d{8}$/.test(digits)) {
    return `254${digits.slice(1)}`;
  }
  if (/^2547\d{8}$/.test(digits)) {
    return digits;
  }
  throw new ApiError(400, 'Enter a valid Kenyan M-Pesa number (07XXXXXXXX or 2547XXXXXXXX).');
}

/**
 * Initiates an STK push. Uses labelled test mode when Daraja credentials are incomplete.
 * Never invents a successful payment — only creates a pending provider request id.
 */
export async function initiateStkPush(input: StkPushRequest): Promise<StkPushResult> {
  const phoneNumber = normalizeMpesaPhone(input.phoneNumber);

  if (env.mpesa.testMode || !env.mpesa.liveEnabled) {
    const checkoutRequestId = `ws_CO_TEST_${crypto.randomBytes(8).toString('hex')}`;
    const merchantRequestId = `TEST-${crypto.randomBytes(6).toString('hex')}`;
    return {
      mode: 'test',
      checkoutRequestId,
      merchantRequestId,
      customerMessage:
        'TEST MODE: M-Pesa Daraja credentials are not fully configured. Payment remains pending until a verified test callback completes.',
    };
  }

  // Live Daraja STK Push — requires configured credentials
  const token = await fetchDarajaAccessToken();
  const timestamp = buildTimestamp();
  const password = Buffer.from(
    `${env.mpesa.shortcode}${env.mpesa.passkey}${timestamp}`,
  ).toString('base64');

  const baseUrl =
    env.mpesa.environment === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';

  const response = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      BusinessShortCode: env.mpesa.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(input.amount),
      PartyA: phoneNumber,
      PartyB: env.mpesa.shortcode,
      PhoneNumber: phoneNumber,
      CallBackURL: env.mpesa.callbackUrl,
      AccountReference: input.accountReference.slice(0, 12),
      TransactionDesc: input.transactionDesc.slice(0, 13),
    }),
  });

  const payload = (await response.json()) as {
    ResponseCode?: string;
    ResponseDescription?: string;
    CustomerMessage?: string;
    CheckoutRequestID?: string;
    MerchantRequestID?: string;
    errorMessage?: string;
  };

  if (!response.ok || payload.ResponseCode !== '0' || !payload.CheckoutRequestID) {
    throw new ApiError(
      502,
      payload.errorMessage ||
        payload.ResponseDescription ||
        'M-Pesa STK push request failed. Payment was not completed.',
    );
  }

  return {
    mode: 'live',
    checkoutRequestId: payload.CheckoutRequestID,
    merchantRequestId: payload.MerchantRequestID || '',
    customerMessage: payload.CustomerMessage || 'Check your phone to complete M-Pesa payment.',
  };
}

async function fetchDarajaAccessToken(): Promise<string> {
  const baseUrl =
    env.mpesa.environment === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';
  const auth = Buffer.from(
    `${env.mpesa.consumerKey}:${env.mpesa.consumerSecret}`,
  ).toString('base64');

  const response = await fetch(
    `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: { Authorization: `Basic ${auth}` },
    },
  );
  const payload = (await response.json()) as { access_token?: string };
  if (!response.ok || !payload.access_token) {
    throw new ApiError(502, 'Unable to authenticate with M-Pesa Daraja API');
  }
  return payload.access_token;
}

function buildTimestamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export { normalizeMpesaPhone };
