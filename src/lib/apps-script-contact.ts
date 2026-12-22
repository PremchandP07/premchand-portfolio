import { detectContactSpam } from './contact-schema';

// ============================================================
// PASTE YOUR GOOGLE APPS SCRIPT WEB APP URL HERE
// (ends with /exec — from Deploy → Manage deployments in Apps Script)
// ============================================================
export const APPS_SCRIPT_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbzmd46tglTJ-ENeZr-zN9xj34vAanYLkkAuteDIMxTE0KAIthX77dqmyw2JAv3TYEE6/exec';

export function isAppsScriptConfigured(url: string = APPS_SCRIPT_WEB_APP_URL): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url.trim());
}

export type AppsScriptPayload = {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string;
  startedAt: number;
};

export async function sendViaAppsScript(
  payload: AppsScriptPayload,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const spam = detectContactSpam(payload);
  if (spam === 'honeypot') return { ok: false, error: 'Unable to process this submission.' };
  if (spam === 'too_fast') return { ok: false, error: 'Please take a moment before submitting your message.' };
  if (!isAppsScriptConfigured()) {
    return { ok: false, error: 'The contact form is not connected yet. Please email me directly.' };
  }

  // text/plain avoids a CORS preflight (Apps Script cannot answer OPTIONS).
  // fetch follows Google's 302 redirect to script.googleusercontent.com, which allows CORS.
  const response = await fetch(APPS_SCRIPT_WEB_APP_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      name: payload.name.trim(),
      email: payload.email.trim(),
      subject: payload.subject.trim(),
      message: payload.message.trim(),
      website: payload.website,
      submittedAt: new Date().toISOString(),
    }),
  });

  if (!response.ok) return { ok: false, error: 'Email delivery failed. Please try again shortly.' };
  let result: { ok?: boolean; error?: string } = {};
  try {
    result = (await response.json()) as typeof result;
  } catch {
    return { ok: false, error: 'Email delivery could not be confirmed. Please try again shortly.' };
  }
  if (result.ok === true) return { ok: true };
  return { ok: false, error: result.error || 'Email delivery failed. Please try again shortly.' };
}
