import { createServerFn } from '@tanstack/react-start';
import type { ContactSubmissionInput, ContactSubmissionResult } from './contact-schema';

export const submitContactMessage = createServerFn({ method: 'POST' })
  .inputValidator((input: ContactSubmissionInput) => input)
  .handler(async ({ data }): Promise<ContactSubmissionResult> => {
    const { handleContactSubmission } = await import('./contact.server');
    return handleContactSubmission(data);
  });