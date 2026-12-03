import { describe, expect, it } from 'vitest';
import { contact, createContactHref } from '@/lib/portfolio-data';

describe('Portfolio contact', () => {
  it('exposes the verified LinkedIn, GitHub, and recipient email details', () => {
    expect(contact.linkedinUrl).toBe('https://www.linkedin.com/in/premchandp07');
    expect(contact.githubUrl).toBe('https://github.com/PremchandP07');
    expect(contact.email).toBe('premchandp.cse@gmail.com');
  });

  it('opens a correctly encoded email to the address supplied in the brief', () => {
    const href = createContactHref({ name: 'Recruiter', email: 'recruiter@example.com', subject: 'DevOps & cloud', message: 'Let’s connect.' });
    expect(href.startsWith('mailto:premchandp.cse@gmail.com?')).toBe(true);
    const query = new URLSearchParams(href.split('?')[1]);
    expect(query.get('subject')).toBe('DevOps & cloud');
    expect(query.get('body')).toBe('Let’s connect.\n\nFrom: Recruiter\nEmail: recruiter@example.com');
  });
});