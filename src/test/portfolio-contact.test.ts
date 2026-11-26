import { describe, expect, it } from 'vitest';
import { createContactHref } from '@/lib/portfolio-data';

describe('Portfolio contact', () => {
  it('opens a correctly encoded email to the address supplied in the brief', () => {
    const href = createContactHref({ name: 'Recruiter', email: 'recruiter@example.com', subject: 'DevOps & cloud', message: 'Let’s connect.' });
    expect(href.startsWith('mailto:premchandp.cse@gmail.com?')).toBe(true);
    const query = new URLSearchParams(href.split('?')[1]);
    expect(query.get('subject')).toBe('DevOps & cloud');
    expect(query.get('body')).toBe('Let’s connect.\n\nFrom: Recruiter\nEmail: recruiter@example.com');
  });
});