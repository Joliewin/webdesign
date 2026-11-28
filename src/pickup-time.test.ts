import { describe, expect, it } from 'vitest';
import { localTimeInZone } from './pickup-time';

describe('pickup time zone conversion', () => {
  it('converts Las Vegas wall time to UTC with the correct standard-time offset', () => {
    expect(localTimeInZone('2026-01-15T11:00', 'America/Los_Angeles'))
      .toBe('2026-01-15T19:00:00.000Z');
  });

  it('converts Las Vegas wall time with the daylight-saving offset', () => {
    expect(localTimeInZone('2026-07-15T11:00', 'America/Los_Angeles'))
      .toBe('2026-07-15T18:00:00.000Z');
  });

  it('rejects a wall time skipped by the daylight-saving transition', () => {
    expect(() => localTimeInZone('2026-03-08T02:30', 'America/Los_Angeles'))
      .toThrow('That local time does not exist.');
  });
});
