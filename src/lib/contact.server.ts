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

// The same normalized message and form session always use the same primary key.
// The existing database constraint makes concurrent requests and retries atomic.
export async function contactSubmissionId(input: {
  name: string; email: string; subject: string; message: string; startedAt: number;
}): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify([
    input.name, input.email, input.subject, input.message, input.startedAt,
  ]));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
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

  try {
  const id = await contactSubmissionId(parsed.data);
  const { data, error } = await supabaseAdmin
    .from('contact_submissions')
    .insert({
      id,
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    })
    .select('id')
    .single();

  if (error?.code === '23505') {
    // Confirm this exact message exists; never update an existing submission.
    const existing = await supabaseAdmin.from('contact_submissions').select('id')
      .eq('id', id).eq('name', parsed.data.name).eq('email', parsed.data.email)
      .eq('subject', parsed.data.subject).eq('message', parsed.data.message).maybeSingle();
    if (!existing.error && existing.data) return { ok: true, id: existing.data.id };
  }

  if (error || !data) {
    console.error('[Contact] Failed to store contact submission:', error?.message ?? 'unknown error');
    return {
      ok: false,
      error: 'Your message could not be saved. No email was sent. Please try again shortly.',
    };
  }

  return { ok: true, id: data.id };
  } catch {
    console.error('[Contact] Contact storage request failed.');
    return {
      ok: false,
      error: 'Saving your message could not be confirmed. No email was sent. Please retry; the same submission will not be saved twice.',
    };
  }
}