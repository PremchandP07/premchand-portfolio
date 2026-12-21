
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import {
  contactSubmissionSchema,
  detectContactSpam,
  type ContactFieldName,
  type ContactSubmissionResult,
} from './contact-schema';

const FIELD_NAMES: readonly ContactFieldName[] = [
  'name',
  'email',
  'subject',
  'message',
];

export const CONTACT_RECIPIENT_EMAIL = 'premchandp.cse@gmail.com';

const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbzw9wEMqtG2MHggrooIwPAxS7TZTTJwgVlhU6DSXa4WnoOLfpSMUHyqIjpRu5k7noTi/exec';

async function sendAppsScriptNotification(input: {
  submissionId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
        submissionId: input.submissionId,
      }),
      redirect: 'follow',
    });

    const responseText = await response.text();

    let result: { success?: boolean; error?: string };

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error('Invalid Apps Script response');
    }

    if (!response.ok || result.success !== true) {
      throw new Error(result.error || 'Email delivery failed');
    }

    return { ok: true };
  } catch (err) {
    console.error('[Contact] Apps Script delivery failed:', err);

    return {
      ok: false,
      error: 'Apps Script email delivery failed.',
    };
  }
}

export async function handleContactSubmission(
  rawInput: unknown,
): Promise<ContactSubmissionResult> {
  const parsed = contactSubmissionSchema.safeParse(rawInput);

  if (!parsed.success) {
    const fieldErrors: Partial<
      Record<ContactFieldName, string>
    > = {};

    for (const issue of parsed.error.issues) {
      const key = issue.path[0];

      if (
        typeof key === 'string' &&
        FIELD_NAMES.includes(key as ContactFieldName)
      ) {
        const field = key as ContactFieldName;

        if (!fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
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
    return {
      ok: false,
      error: 'Unable to process this submission.',
    };
  }

  if (spamReason === 'too_fast') {
    return {
      ok: false,
      error: 'Please take a moment before submitting your message.',
    };
  }

  let insertedId: string;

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
      console.error(
        '[Contact] Failed to store contact submission:',
        error?.message ?? 'unknown error',
      );

      return {
        ok: false,
        error:
          'Unable to submit your message right now. Please try again shortly.',
      };
    }

    insertedId = data.id;
  } catch (err) {
    console.error('[Contact] Database error:', err);

    return {
      ok: false,
      error:
        'Unable to submit your message right now. Please try again shortly.',
    };
  }

  const emailResult = await sendAppsScriptNotification({
    submissionId: insertedId,
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  if (!emailResult.ok) {
    return {
      ok: false,
      error:
        'Your message was saved, but email notification could not be delivered right now. Please try again shortly.',
    };
  }

  return {
    ok: true,
    id: insertedId,
  };
}
