import { webcrypto } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveThenNotifyContact } from '@/lib/contact-flow';
import { contactSubmissionId, handleContactSubmission } from '@/lib/contact.server';

const database = vi.hoisted(() => ({
  rows: new Map<string, Record<string, unknown>>(),
  fail: false,
  from: vi.fn(),
}));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: { from: database.from } }));

const payload = () => ({
  name: 'Isolated Test Visitor', email: 'isolated@example.com',
  subject: 'TEST_CONTACT_SAVE_FIRST', message: 'An isolated contact submission used to verify saving before email.',
  website: '', startedAt: Date.now() - 10000,
});

beforeEach(() => {
  vi.stubGlobal('crypto', webcrypto);
  database.rows.clear();
  database.fail = false;
  database.from.mockReset();
  database.from.mockImplementation(() => {
    const filters: Record<string, unknown> = {};
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { filters[key] = value; return query; },
      maybeSingle: async () => ({
        data: Array.from(database.rows.values()).find((row) => Object.entries(filters).every(([key, value]) => row[key] === value)) ?? null,
        error: null,
      }),
      insert: (row: Record<string, unknown>) => ({ select: () => ({ single: async () => {
        if (database.fail) return { data: null, error: { code: 'XX000', message: 'Isolated database failure' } };
        const id = String(row['id']);
        if (database.rows.has(id)) return { data: null, error: { code: '23505', message: 'Duplicate key' } };
        database.rows.set(id, row);
        return { data: { id }, error: null };
      } }) }),
    };
    return query;
  });
});

describe('Save-first contact flow', () => {
  it('saves every visitor field before notifying and returns success only after notification', async () => {
    const input = payload();
    const notify = vi.fn(async () => {
      expect(database.rows.size).toBe(1);
      expect(Array.from(database.rows.values())[0]).toMatchObject({
        name: input.name, email: input.email, subject: input.subject, message: input.message,
      });
      return { ok: true as const };
    });
    const result = await saveThenNotifyContact(input, handleContactSubmission, notify);
    expect(result.ok).toBe(true);
    expect(notify).toHaveBeenCalledWith(input);
  });

  it('uses one primary key for concurrent duplicate submissions and retries', async () => {
    const input = payload();
    const results = await Promise.all([handleContactSubmission(input), handleContactSubmission(input)]);
    expect(results[0]).toEqual(results[1]);
    expect(results.every((result) => result.ok)).toBe(true);
    expect(database.rows.size).toBe(1);
    expect(await handleContactSubmission(input)).toEqual(results[0]);
    expect(database.rows.size).toBe(1);
    expect(await contactSubmissionId(input)).not.toBe(await contactSubmissionId({ ...input, message: input.message + ' changed' }));
  });

  it('rejects invalid required fields on the server before touching storage or email', async () => {
    const notify = vi.fn();
    const result = await saveThenNotifyContact({ ...payload(), email: 'invalid' }, handleContactSubmission, notify);
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: 'Please enter a valid email address.' } });
    expect(database.from).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
  });

  it('preserves server-side honeypot and minimum-fill-time protection', async () => {
    expect(await handleContactSubmission({ ...payload(), website: 'spam' })).toEqual({ ok: false, error: 'Unable to process this submission.' });
    expect(await handleContactSubmission({ ...payload(), startedAt: Date.now() })).toEqual({ ok: false, error: 'Please take a moment before submitting your message.' });
    expect(database.from).not.toHaveBeenCalled();
  });

  it('does not send email when the database rejects the insert', async () => {
    database.fail = true;
    const notify = vi.fn();
    expect(await saveThenNotifyContact(payload(), handleContactSubmission, notify)).toEqual({
      ok: false, error: 'Your message could not be saved. No email was sent. Please try again shortly.',
    });
    expect(database.rows.size).toBe(0);
    expect(notify).not.toHaveBeenCalled();
  });

  it('keeps the saved row after email rejection and reuses it when delivery is retried', async () => {
    const input = payload();
    const notify = vi.fn().mockResolvedValueOnce({ ok: false, error: 'Email delivery failed.' }).mockResolvedValueOnce({ ok: true });
    expect(await saveThenNotifyContact(input, handleContactSubmission, notify)).toEqual({
      ok: false, error: 'Your message was saved, but email delivery was not confirmed. Email delivery failed. Retrying will not save another copy.',
    });
    expect(database.rows.size).toBe(1);
    expect((await saveThenNotifyContact(input, handleContactSubmission, notify)).ok).toBe(true);
    expect(database.rows.size).toBe(1);
  });

  it('handles uncertain storage responses without sending email', async () => {
    const notify = vi.fn();
    expect(await saveThenNotifyContact(payload(), async () => { throw new Error('Timeout'); }, notify)).toEqual({
      ok: false, error: 'Saving your message could not be confirmed. No email was sent. Please retry; the same submission will not be saved twice.',
    });
    expect(notify).not.toHaveBeenCalled();
  });

  it('does not show success when the email network request throws', async () => {
    expect(await saveThenNotifyContact(payload(), handleContactSubmission, async () => { throw new Error('Network failure'); })).toEqual({
      ok: false, error: 'Your message was saved, but email delivery could not be confirmed. Please retry; another copy will not be saved.',
    });
    expect(database.rows.size).toBe(1);
  });
});