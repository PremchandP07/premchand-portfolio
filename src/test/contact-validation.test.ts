import { describe, expect, it } from 'vitest';
import { contactSubmissionSchema, detectContactSpam, MIN_CONTACT_FILL_MS } from '@/lib/contact-schema';

describe('Contact form validation and spam protection', () => {
  it('accepts a complete valid contact submission', () => {
    const now = 1_700_000_010_000;
    const parsed = contactSubmissionSchema.safeParse({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      subject: 'DevOps role inquiry',
      message: 'We would love to discuss an AWS and Kubernetes DevOps engineer opening.',
      website: '',
      startedAt: now - MIN_CONTACT_FILL_MS - 500,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(detectContactSpam(parsed.data, now)).toBeNull();
    }
  });

  it('rejects missing fields, invalid email, and short messages', () => {
    const parsed = contactSubmissionSchema.safeParse({
      name: 'A',
      email: 'not-an-email',
      subject: '',
      message: 'short',
      website: '',
      startedAt: 1_700_000_000_000,
    });
    expect(parsed.success).toBe(false);
  });

  it('flags filled honeypot fields and instantaneous bot submissions', () => {
    const now = 1_700_000_010_000;
    expect(detectContactSpam({ website: 'https://spam.example', startedAt: now - 5000 }, now)).toBe('honeypot');
    expect(detectContactSpam({ website: '', startedAt: now - 200 }, now)).toBe('too_fast');
  });
});