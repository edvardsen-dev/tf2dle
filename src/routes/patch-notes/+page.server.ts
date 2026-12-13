import { recordPageView } from '#lib/features/metrics/record-page-view/dependencies.server.ts';

export const load = async () => {
	await recordPageView.execute('/patch-notes');

	return {};
};
