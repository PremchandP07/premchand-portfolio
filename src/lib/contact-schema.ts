import { z } from 'zod';

export const MIN_CONTACT_FILL_MS = 1500;

export const contactSubmissionSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or fewer.'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(255, 'Email must be 255 characters or fewer.'),
  subject: z
    .string()
    .trim()
    .min(2, 'Please enter a subject (at least 2 characters).')
    .max(160, 'Subject must be 160 characters or fewer.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please enter a message of at least 10 characters.')
    .max(4000, 'Message must be 4,000 characters or fewer.'),
  website: z.string().max(200).optional().default(''),
  startedAt: z.number().int().positive(),
});

export type ContactSubmissionInput = z.input<typeof contactSubmissionSchema>;
export type ContactFieldName = 'name' | 'email' | 'subject' | 'message';

export type ContactSubmissionResult =
  | { ok: true; id: string }
  | { ok: false; error: string; fieldErrors?: Partial<Record<ContactFieldName, string>> };

export function detectContactSpam(
  input: { website?: string | undefined; startedAt: number },
  nowMs: number = Date.now(),
): 'honeypot' | 'too_fast' | null {
  if (input.website && input.website.trim().length > 0) return 'honeypot';
  if (nowMs - input.startedAt < MIN_CONTACT_FILL_MS) return 'too_fast';
  return null;
}