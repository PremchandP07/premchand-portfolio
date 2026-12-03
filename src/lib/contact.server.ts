import { supabaseAdmin } from '@/integrations/supabase/client.server';
import {
  contactSubmissionSchema,
  detectContactSpam,
  type ContactFieldName,
  type ContactSubmissionResult,
} from './contact-schema';

const FIELD_NAMES: readonly ContactFieldName[] = ['name', 'email', 'subject', 'message'];
const GMAIL_GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_mail/gmail/v1';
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
}): { mimeMessage: string; raw: string } {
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

  const mimeMessage = [
    `To: ${CONTACT_RECIPIENT_EMAIL}`,
    `Reply-To: ${formatReplyTo(cleanName, cleanEmail)}`,
    `Subject: ${encodeMimeHeader(`[Portfolio Contact] ${cleanSubject}`)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    body,
  ].join('\r\n');

  const raw = toBase64(mimeMessage).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return { mimeMessage, raw };
}

async function sendGmailNotification(raw: string): Promise<{ ok: true; messageId: string } | { ok: false; error: string }> {
  const lovableApiKey = process.env['LOVABLE_API_KEY'];
  const googleMailApiKey = process.env['GOOGLE_MAIL_API_KEY'];

  if (!lovableApiKey || !googleMailApiKey) {
    console.error('[Contact] Gmail connector credentials are missing in the server environment.');
    return { ok: false, error: 'Gmail connector is not configured.' };
  }

  const response = await fetch(`${GMAIL_GATEWAY_URL}/users/me/messages/send`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${lovableApiKey}`,
      'X-Connection-Api-Key': googleMailApiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error(`[Contact] Gmail API send failed [${response.status}]: ${errorBody}`);
    return { ok: false, error: `Gmail API request failed [${response.status}]` };
  }

  const payload = (await response.json()) as { id?: string };
  return { ok: true, messageId: payload.id ?? 'sent' };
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

  const { raw } = buildContactNotificationEmail({
    submissionId: data.id,
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  const emailResult = await sendGmailNotification(raw);
  if (!emailResult.ok) {
    return {
      ok: false,
      error: 'Your message was saved, but email notification could not be delivered right now. Please try again shortly.',
    };
  }

  return { ok: true, id: data.id };
}