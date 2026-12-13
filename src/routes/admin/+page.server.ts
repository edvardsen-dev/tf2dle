import {
	clearAdminSessionCookie,
	requireAdmin
} from '#lib/features/admin-session/controller.server.ts';
import { getDashboard } from '#lib/features/metrics/get-dashboard/dependencies.server.ts';
import { getMetricsLogging } from '#lib/features/metrics/get-logging/dependencies.server.ts';
import { setMetricsLogging } from '#lib/features/metrics/set-logging/dependencies.server.ts';
import { redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, url }) => {
	requireAdmin(cookies);

	const [metrics, metricsLoggingEnabled] = await Promise.all([
		getDashboard.execute(url.searchParams.get('month')),
		getMetricsLogging.execute()
	]);

	return {
		metrics,
		metricsLoggingEnabled
	};
};

export const actions: Actions = {
	logout: async ({ cookies }) => {
		requireAdmin(cookies);
		clearAdminSessionCookie(cookies);
		redirect(303, '/admin/login');
	},
	setMetricsLogging: async ({ cookies, request, url }) => {
		requireAdmin(cookies);

		const formData = await request.formData();
		const enabled = formData.get('enabled') === 'true';

		await setMetricsLogging.execute(enabled);
		redirect(303, `/admin${url.search}`);
	}
};
