import { afterEach, expect, it, vi } from 'vitest';
import { load } from '../../../../src/routes/(app)/wrapped/+page.ts';

afterEach(() => {
	vi.useRealTimers();
});

it('opens the page in December', () => {
	vi.useFakeTimers({ now: new Date('2026-12-31T23:59:59Z') });
	expect(load()).toEqual({ year: 2026, version: 'legacy' });
});

it('closes the page on January 1st without a deploy', () => {
	vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') });
	expect(() => load()).toThrow(expect.objectContaining({ status: 404 }));
});

it('serves the yearly Wrapped from December 10th 2027', () => {
	vi.useFakeTimers({ now: new Date('2027-12-09T23:59:59Z') });
	expect(() => load()).toThrow(expect.objectContaining({ status: 404 }));
	vi.setSystemTime(new Date('2027-12-10T00:00:00Z'));
	expect(load()).toEqual({ year: 2027, version: 'yearly' });
});
