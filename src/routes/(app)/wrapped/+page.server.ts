import { recordPageView } from '#lib/features/metrics/record-page-view/dependencies.server.ts';
import { isWrappedSeason } from '#lib/features/wrapped/wrapped.ts';

export const load = async () => {
	// Only count views while the page is actually open; +page.ts 404s outside December.
	if (isWrappedSeason(new Date())) await recordPageView.execute('/wrapped');

	return {};
};
