import { error } from '@sveltejs/kit';
import { isWrappedSeason, wrappedVersion, wrappedYear } from '#lib/features/wrapped/season.ts';

// Checked on every request, so the page opens and closes each December without a deploy.
export const load = () => {
	const now = new Date();
	if (!isWrappedSeason(now)) error(404, 'Wrapped is back in December.');
	const year = wrappedYear(now);
	return { year, version: wrappedVersion(year) };
};
