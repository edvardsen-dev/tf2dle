import { getPublicNotification } from '#lib/features/notifications/get-public/dependencies.server.ts';
import type { LayoutServerLoad } from './$types';

export const load = (async () => {
	const res = await getPublicNotification.execute();
	const notification = res.ok ? res.notification : null;

	return { notification };
}) satisfies LayoutServerLoad;
