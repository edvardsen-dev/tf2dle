import { expect, it } from 'vitest';
import { GetAdminNotificationService } from '#lib/features/notifications/get-admin/service.server.ts';

it('returns the full saved state for admin editing, including disabled notifications', async () => {
	const notification = {
		id: 1,
		version: 3,
		enabled: false,
		type: 'warning',
		content: 'Maintenance'
	};
	await expect(
		new GetAdminNotificationService({ getAppNotification: async () => notification }).execute()
	).resolves.toEqual({ ok: true, data: notification });
});

it('keeps missing and failed reads distinct', async () => {
	await expect(
		new GetAdminNotificationService({ getAppNotification: async () => null }).execute()
	).resolves.toEqual({ ok: true, data: null });
	await expect(
		new GetAdminNotificationService({
			getAppNotification: async () => {
				throw new Error('offline');
			}
		}).execute()
	).resolves.toEqual({ ok: false, reason: 'db_error' });
});
