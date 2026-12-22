import { sendViaAppsScript, type AppsScriptPayload } from './apps-script-contact';
import type { ContactSubmissionResult } from './contact-schema';

type SaveContact = (payload: AppsScriptPayload) => Promise<ContactSubmissionResult>;
type NotifyContact = typeof sendViaAppsScript;

export async function saveThenNotifyContact(
  payload: AppsScriptPayload,
  save: SaveContact,
  notify: NotifyContact = sendViaAppsScript,
): Promise<ContactSubmissionResult> {
  let stored: ContactSubmissionResult;
  try {
    stored = await save(payload);
  } catch {
    return { ok: false, error: 'Saving your message could not be confirmed. No email was sent. Please retry; the same submission will not be saved twice.' };
  }
  if (!stored.ok) return stored;

  try {
    const delivery = await notify(payload);
    if (delivery.ok) return stored;
    return { ok: false, error: `Your message was saved, but email delivery was not confirmed. ${delivery.error} Retrying will not save another copy.` };
  } catch {
    return { ok: false, error: 'Your message was saved, but email delivery could not be confirmed. Please retry; another copy will not be saved.' };
  }
}