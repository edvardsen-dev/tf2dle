import { afterEach, expect, it, vi } from 'vitest';
import { load } from '../../../../src/routes/(app)/wrapped/+page.ts';

afterEach(() => {
	vi.useRealTimers();
});

it('opens the page in December', () => {
	vi.useFakeTimers({ now: new Date('2026-12-31T23:59:59Z') });
	expect(load()).toEqual({ year: 2026 });
});

it('closes the page on January 1st without a deploy', () => {
	vi.useFakeTimers({ now: new Date('2027-01-01T00:00:00Z') });
	expect(() => load()).toThrow(expect.objectContaining({ status: 404 }));
});
