import { createServerFn } from '@tanstack/react-start';
import { contactSubmissionSchema, type ContactSubmissionResult } from './contact-schema';

export const submitContactMessage = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => contactSubmissionSchema.parse(input))
  .handler(async ({ data }): Promise<ContactSubmissionResult> => {
    const { handleContactSubmission } = await import('./contact.server');
    return handleContactSubmission(data);
  });