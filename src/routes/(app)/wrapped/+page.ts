import { error } from '@sveltejs/kit';
import { isWrappedSeason, wrappedYear } from '#lib/features/wrapped/wrapped.ts';

// Checked on every request, so the page closes on January 1st without a deploy.
export const load = () => {
	const now = new Date();
	if (!isWrappedSeason(now)) error(404, 'Wrapped is back in December.');
	return { year: wrappedYear(now) };
};
