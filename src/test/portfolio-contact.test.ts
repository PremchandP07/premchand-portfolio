import { describe, expect, it } from 'vitest';
import { contact, createContactHref } from '@/lib/portfolio-data';

describe('Portfolio contact', () => {
  it('exposes the verified LinkedIn, GitHub, and recipient email details', () => {
    expect(contact.linkedinUrl).toBe('https://www.linkedin.com/in/premchandp07');
    expect(contact.githubUrl).toBe('https://github.com/PremchandP07');
    expect(contact.email).toBe('premchandp.cse@gmail.com');
  });

  it('configures the Hero resume download from the verified Google Drive PDF with the requested filename', () => {
    expect(contact.resumeUrl).toBe('/api/resume');
    expect(contact.resumeFilename).toBe('Premchand_Resume.pdf');
    expect(contact.resumeDriveFileId).toBe('1uxDytDyo_1KYgQaonUIK576l0ZvyCb3q');
    expect(contact.resumeDriveDownloadUrl).toBe('https://drive.google.com/uc?export=download&id=1uxDytDyo_1KYgQaonUIK576l0ZvyCb3q');
  });

  it('opens a correctly encoded email to the address supplied in the brief', () => {
    const href = createContactHref({ name: 'Recruiter', email: 'recruiter@example.com', subject: 'DevOps & cloud', message: 'Let’s connect.' });
    expect(href.startsWith('mailto:premchandp.cse@gmail.com?')).toBe(true);
    const query = new URLSearchParams(href.split('?')[1]);
    expect(query.get('subject')).toBe('DevOps & cloud');
    expect(query.get('body')).toBe('Let’s connect.\n\nFrom: Recruiter\nEmail: recruiter@example.com');
  });
});