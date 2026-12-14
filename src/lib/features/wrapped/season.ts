// When Wrapped is open, and which version a year gets. Checked per request, so no deploy is needed.

/** Wrapped 2026 was built from all-time stats; later years use the dated history log. */
export const LAST_LEGACY_YEAR = 2026;

export type WrappedVersion = 'legacy' | 'yearly';

export function wrappedYear(now: Date): number {
	return now.getUTCFullYear();
}

export function wrappedVersion(year: number): WrappedVersion {
	return year <= LAST_LEGACY_YEAR ? 'legacy' : 'yearly';
}

/**
 * UTC, like the daily reset. Wrapped 2026 opened on December 1st; from 2027 it opens on
 * December 10th. It closes on January 1st.
 */
export function isWrappedSeason(now: Date): boolean {
	if (now.getUTCMonth() !== 11) return false;
	return wrappedVersion(wrappedYear(now)) === 'legacy' || now.getUTCDate() >= 10;
}
