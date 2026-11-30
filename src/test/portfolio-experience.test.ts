import { describe, expect, it } from 'vitest';
import { experiences } from '@/lib/portfolio-data';

describe('Portfolio experience data', () => {
  it('includes all three internships with complete resume responsibilities', () => {
    expect(experiences.map((item) => item.company)).toEqual([
      'InternStudio (iStudio)',
      'CoreXTech IT Services Pvt. Ltd.',
      'Navodita Infotech',
    ]);
    expect(experiences[0]?.points).toHaveLength(4);
    expect(experiences[1]?.points).toHaveLength(4);
    expect(experiences[2]?.points).toHaveLength(3);
  });
});