import { supabaseAdmin } from '@/integrations/supabase/client.server';
import {
  contactSubmissionSchema,
  detectContactSpam,
  type ContactFieldName,
  type ContactSubmissionResult,
} from './contact-schema';

const FIELD_NAMES: readonly ContactFieldName[] = ['name', 'email', 'subject', 'message'];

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

  return { ok: true, id: data.id };
}