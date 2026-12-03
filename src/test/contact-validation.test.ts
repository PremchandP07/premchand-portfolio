import { describe, expect, it } from 'vitest';
import { contactSubmissionSchema, detectContactSpam, MIN_CONTACT_FILL_MS } from '@/lib/contact-schema';
import { buildContactNotificationEmail, CONTACT_RECIPIENT_EMAIL } from '@/lib/contact.server';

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

  it('builds a Gmail RFC 2822 notification addressed to premchandp.cse@gmail.com with visitor Reply-To and UTF-8 safety', () => {
    const { mimeMessage, raw } = buildContactNotificationEmail({
      submissionId: 'sub-123',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      subject: 'DevOps role — Kubernetes\r\nBcc: attacker@evil.test',
      message: 'Let’s discuss AWS & Kubernetes.',
    });

    expect(CONTACT_RECIPIENT_EMAIL).toBe('premchandp.cse@gmail.com');
    expect(mimeMessage).toContain('To: premchandp.cse@gmail.com\r\n');
    expect(mimeMessage).toContain('Reply-To: "Alex Rivera" <alex@example.com>\r\n');
    expect(mimeMessage).not.toContain('\r\nBcc:');
    expect(mimeMessage).toContain('Name: Alex Rivera');
    expect(mimeMessage).toContain('Email: alex@example.com');
    expect(mimeMessage).toContain('Let’s discuss AWS & Kubernetes.');
    expect(raw).not.toMatch(/[+/=]/);
  });
});