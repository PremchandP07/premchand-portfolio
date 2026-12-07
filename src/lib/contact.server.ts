import nodemailer from 'nodemailer';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import {
  contactSubmissionSchema,
  detectContactSpam,
  type ContactFieldName,
  type ContactSubmissionResult,
} from './contact-schema';

const FIELD_NAMES: readonly ContactFieldName[] = ['name', 'email', 'subject', 'message'];
export const CONTACT_RECIPIENT_EMAIL = 'premchandp.cse@gmail.com';

function toBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function encodeMimeHeader(value: string): string {
  const clean = sanitizeHeaderValue(value);
  return /^[\x20-\x7E]*$/.test(clean) ? clean : `=?UTF-8?B?${toBase64(clean)}?=`;
}

function formatReplyTo(name: string, email: string): string {
  const cleanEmail = sanitizeHeaderValue(email);
  const cleanName = sanitizeHeaderValue(name).replace(/["\\<>]/g, '');
  if (!cleanName) return cleanEmail;
  const encodedName = /^[\x20-\x7E]*$/.test(cleanName)
    ? `"${cleanName}"`
    : `=?UTF-8?B?${toBase64(cleanName)}?=`;
  return `${encodedName} <${cleanEmail}>`;
}

export function buildContactNotificationEmail(input: {
  submissionId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): { mimeMessage: string; raw: string; replyTo: string; subject: string; text: string } {
  const cleanName = sanitizeHeaderValue(input.name);
  const cleanEmail = sanitizeHeaderValue(input.email);
  const cleanSubject = sanitizeHeaderValue(input.subject);
  const normalizedMessage = input.message.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const body = [
    'New portfolio contact message received:',
    '',
    `Name: ${cleanName}`,
    `Email: ${cleanEmail}`,
    `Subject: ${cleanSubject}`,
    `Submission ID: ${input.submissionId}`,
    '',
    'Message:',
    normalizedMessage,
  ].join('\r\n');

  const replyTo = formatReplyTo(cleanName, cleanEmail);
  const subjectLine = `[Portfolio Contact] ${cleanSubject}`;

  const mimeMessage = [
    `To: ${CONTACT_RECIPIENT_EMAIL}`,
    `Reply-To: ${replyTo}`,
    `Subject: ${encodeMimeHeader(subjectLine)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
  ].join('\r\n');

  const raw = toBase64(mimeMessage).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return {
    mimeMessage,
    raw,
    replyTo,
    subject: sanitizeHeaderValue(subjectLine),
    text: body.replace(/\r\n/g, '\n'),
  };
}

async function sendGmailNotification(mail: {
  replyTo: string;
  subject: string;
  text: string;
}): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  const gmailUser = process.env['GMAIL_USER']?.trim();
  const gmailAppPassword = process.env['GMAIL_APP_PASSWORD']?.replace(/\s+/g, '');
  const contactEmail = sanitizeHeaderValue(process.env['CONTACT_EMAIL']?.trim() || CONTACT_RECIPIENT_EMAIL);

  if (!gmailUser || !gmailAppPassword) {
    console.error('[Contact] Gmail SMTP credentials (GMAIL_USER / GMAIL_APP_PASSWORD) are missing in the server environment.');
    return { ok: false, error: 'Gmail SMTP is not configured.' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
    });

    const info = await transporter.sendMail({
      from: `"Portfolio Contact" <${gmailUser}>`,
      to: contactEmail,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
    });

    return { ok: true, messageId: info.messageId || 'sent' };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown SMTP error';
    console.error(`[Contact] Gmail SMTP send failed: ${message}`);
    return { ok: false, error: 'Gmail SMTP delivery failed.' };
  }
}

export async function handleContactSubmission(rawInput: unknown): Promise<ContactSubmissionResult> {
  const parsed = contactSubmissionSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: Partial<Record<ContactFieldName, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string' && FIELD_NAMES.includes(key as ContactFieldName)) {
        const field = key as ContactFieldName;
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
    }
    return {
      ok: false,
      error: 'Please review the highlighted fields and try again.',
      fieldErrors,
    };
  }

  const spamReason = detectContactSpam({
    website: parsed.data.website,
    startedAt: parsed.data.startedAt,
  });

  if (spamReason === 'honeypot') {
    return { ok: false, error: 'Unable to process this submission.' };
  }

  if (spamReason === 'too_fast') {
    return {
      ok: false,
      error: 'Please take a moment before submitting your message.',
    };
  }

  let insertedId: string | undefined;
  try {
    const { data, error } = await supabaseAdmin
      .from('contact_submissions')
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .select('id')
      .single();

    if (error || !data) {
      console.error('[Contact] Failed to store contact submission:', error?.message ?? 'unknown error');
      return {
        ok: false,
        error: 'Unable to submit your message right now. Please try again shortly.',
      };
    }

    insertedId = data.id;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[Contact] Database error while storing contact submission:', message);
    return {
      ok: false,
      error: 'Unable to submit your message right now. Please try again shortly.',
    };
  }

  const emailPayload = buildContactNotificationEmail({
    submissionId: insertedId,
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  const emailResult = await sendGmailNotification(emailPayload);
  if (!emailResult.ok) {
    return {
      ok: false,
      error: 'Your message was saved, but email notification could not be delivered right now. Please try again shortly.',
    };
  }

  return { ok: true, id: insertedId };
}