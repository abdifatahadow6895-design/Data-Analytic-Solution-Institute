import nodemailer from 'nodemailer';
import { User } from '../../models/User';

const CONTACT_EMAIL = 'Dasiinstitute@gmail.com';

export interface EmailResult {
  delivered: boolean;
  reason: 'sent' | 'not_configured' | 'failed';
}

function smtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
}

/** Escape user-controlled strings before interpolating them into HTML email. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function brandedHtml(title: string, body: string): string {
  const safeTitle = escapeHtml(title);
  const safeBody = escapeHtml(body).replace(/\r\n|\n|\r/g, '<br>');
  return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;color:#0B1F4A;line-height:1.5">
  <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6d28d9">Data Analytic Solution Institute</p>
  <h1 style="font-size:20px">${safeTitle}</h1>
  <p>${safeBody}</p>
  <p style="font-size:12px;color:#475569">Official contact: ${CONTACT_EMAIL}</p>
  </body></html>`;
}

/**
 * Sends one message when SMTP is configured.
 * Returns not_configured or failed without throwing, and never reports sent unless the provider accepts it.
 */
export async function sendInstitutionEmail(input: {
  to: string;
  subject: string;
  text: string;
}): Promise<EmailResult> {
  if (!smtpConfigured()) {
    console.info('Email not sent: SMTP is not configured');
    return { delivered: false, reason: 'not_configured' };
  }
  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    const from = process.env.SMTP_FROM?.trim() || CONTACT_EMAIL;
    const info = await transporter.sendMail({
      from: `Data Analytic Solution Institute <${from}>`,
      to: input.to,
      replyTo: CONTACT_EMAIL,
      subject: input.subject,
      text: `${input.text}\n\nData Analytic Solution Institute\n${CONTACT_EMAIL}`,
      html: brandedHtml(input.subject, input.text),
    });
    if (!info.accepted?.length) {
      console.error('Email provider did not accept the message');
      return { delivered: false, reason: 'failed' };
    }
    return { delivered: true, reason: 'sent' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Email delivery failed';
    console.error('Email delivery failed', message);
    return { delivered: false, reason: 'failed' };
  }
}

export async function emailUser(userId: string, subject: string, text: string): Promise<EmailResult> {
  const user = await User.findById(userId).select('email').lean();
  if (!user?.email) return { delivered: false, reason: 'failed' };
  return sendInstitutionEmail({ to: user.email, subject, text });
}

export async function sendPasswordResetEmail(to: string, rawToken: string): Promise<EmailResult> {
  const base = process.env.PUBLIC_APP_URL?.replace(/\/$/, '');
  const link = base ? `${base}/reset-password?token=${encodeURIComponent(rawToken)}` : '';
  const text = link
    ? `Use this link within one hour to reset your DASI password: ${link}`
    : 'A password reset was requested. The public site URL is not configured, so the reset link could not be included.';
  return sendInstitutionEmail({
    to,
    subject: 'Reset your DASI password',
    text,
  });
}
