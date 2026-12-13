import { requireAdmin } from '#lib/features/admin-session/controller.server.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	requireAdmin(cookies);
};
