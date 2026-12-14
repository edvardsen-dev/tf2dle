import { describe, expect, it } from 'vitest';
import { isWrappedSeason, wrappedVersion, wrappedYear } from '#lib/features/wrapped/season.ts';

describe('isWrappedSeason', () => {
	it.each([
		['2026-11-30T23:59:59Z', false],
		['2026-12-01T00:00:00Z', true],
		['2026-12-31T23:59:59Z', true],
		['2027-01-01T00:00:00Z', false],
		['2027-06-15T12:00:00Z', false],
		['2027-12-01T00:00:00Z', false],
		['2027-12-09T23:59:59Z', false],
		['2027-12-10T00:00:00Z', true],
		['2027-12-31T23:59:59Z', true],
		['2028-01-01T00:00:00Z', false],
		['2030-12-10T00:00:00Z', true]
	])('at %s is %s', (date, expected) => {
		expect(isWrappedSeason(new Date(date))).toBe(expected);
	});

	it('uses the UTC year', () => {
		expect(wrappedYear(new Date('2026-12-31T23:59:59Z'))).toBe(2026);
	});
});

it('keeps 2026 on the legacy Wrapped and moves every later year to the yearly one', () => {
	expect(wrappedVersion(2026)).toBe('legacy');
	expect(wrappedVersion(2027)).toBe('yearly');
	expect(wrappedVersion(2031)).toBe('yearly');
});
