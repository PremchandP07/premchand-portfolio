import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  APPS_SCRIPT_WEB_APP_URL,
  isAppsScriptConfigured,
  sendViaAppsScript,
  type AppsScriptPayload,
} from '@/lib/apps-script-contact';

const payload: AppsScriptPayload = {
  name: 'Portfolio Integration Test',
  email: 'visitor@example.com',
  subject: 'Contact form delivery test',
  message: 'This verifies the complete contact form payload and response handling.',
  website: '',
  startedAt: Date.now() - 5000,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Google Apps Script contact integration', () => {
  it('uses the deployed Web App URL supplied by the portfolio owner', () => {
    expect(APPS_SCRIPT_WEB_APP_URL).toBe('https://script.google.com/macros/s/AKfycbzmd46tglTJ-ENeZr-zN9xj34vAanYLkkAuteDIMxTE0KAIthX77dqmyw2JAv3TYEE6/exec');
    expect(isAppsScriptConfigured()).toBe(true);
  });

  it('sends every visitor field as JSON and follows Google redirects', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(sendViaAppsScript(payload)).resolves.toEqual({ ok: true });
    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    if (!call) return;
    const [url, options] = call as [string, RequestInit];
    expect(url).toBe(APPS_SCRIPT_WEB_APP_URL);
    expect(options.method).toBe('POST');
    expect(options.redirect).toBe('follow');
    expect(options.headers).toEqual({ 'Content-Type': 'text/plain;charset=utf-8' });
    expect(JSON.parse(String(options.body))).toEqual({
      name: payload.name,
      email: payload.email,
      subject: payload.subject,
      message: payload.message,
      website: '',
      submittedAt: expect.any(String),
    });
  });

  it('does not report success when Apps Script rejects delivery', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      ok: false,
      error: 'Email delivery failed. Please try again shortly.',
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })));

    await expect(sendViaAppsScript(payload)).resolves.toEqual({
      ok: false,
      error: 'Email delivery failed. Please try again shortly.',
    });
  });
});
