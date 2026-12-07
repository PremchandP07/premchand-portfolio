import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN_CONTACT_FILL_MS } from '@/lib/contact-schema';

const { singleMock, sendMailMock, createTransportMock } = vi.hoisted(() => ({
  singleMock: vi.fn(),
  sendMailMock: vi.fn(),
  createTransportMock: vi.fn(),
}));

vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: {
    from: () => ({
      insert: () => ({
        select: () => ({
          single: singleMock,
        }),
      }),
    }),
  },
}));

vi.mock('nodemailer', () => ({
  default: {
    createTransport: createTransportMock.mockImplementation(() => ({
      sendMail: sendMailMock,
    })),
  },
}));

import { handleContactSubmission } from '@/lib/contact.server';

const validPayload = () => ({
  name: 'Alex Rivera',
  email: 'alex@example.com',
  subject: 'DevOps role inquiry',
  message: 'We would love to discuss an AWS and Kubernetes DevOps engineer opening.',
  website: '',
  startedAt: Date.now() - MIN_CONTACT_FILL_MS - 1000,
});

describe('Contact server submission handler', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env['GMAIL_USER'] = 'premchandp.cse@gmail.com';
    process.env['GMAIL_APP_PASSWORD'] = 'abcd efgh ijkl mnop';
    process.env['CONTACT_EMAIL'] = 'premchandp.cse@gmail.com';
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns a safe error and skips email when database insertion fails', async () => {
    singleMock.mockResolvedValueOnce({ data: null, error: { message: 'connection refused' } });

    const result = await handleContactSubmission(validPayload());

    expect(result).toEqual({
      ok: false,
      error: 'Unable to submit your message right now. Please try again shortly.',
    });
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it('reports saved-but-email-failed when database succeeds and SMTP throws', async () => {
    singleMock.mockResolvedValueOnce({ data: { id: 'sub-1' }, error: null });
    sendMailMock.mockRejectedValueOnce(new Error('Invalid login'));

    const result = await handleContactSubmission(validPayload());

    expect(result).toEqual({
      ok: false,
      error: 'Your message was saved, but email notification could not be delivered right now. Please try again shortly.',
    });
    expect(sendMailMock).toHaveBeenCalledTimes(1);
  });

  it('saves to Supabase and sends Gmail SMTP notification when configured', async () => {
    singleMock.mockResolvedValueOnce({ data: { id: 'sub-2' }, error: null });
    sendMailMock.mockResolvedValueOnce({ messageId: '<msg-2@gmail.com>' });

    const result = await handleContactSubmission(validPayload());

    expect(result).toEqual({ ok: true, id: 'sub-2' });
    expect(createTransportMock).toHaveBeenCalledWith({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: 'premchandp.cse@gmail.com',
        pass: 'abcdefghijklmnop',
      },
    });
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'premchandp.cse@gmail.com',
        replyTo: '"Alex Rivera" <alex@example.com>',
        subject: '[Portfolio Contact] DevOps role inquiry',
      }),
    );
  });
});
