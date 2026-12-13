import type { AppNotification } from '#lib/types.ts';
import type { NotificationRecord } from '#lib/features/notifications/contracts.ts';

export class GetPublicNotificationService {
	constructor(
		private readonly repo: { getAppNotification(): Promise<NotificationRecord | null> }
	) {}
	async execute(): Promise<
		{ ok: true; notification: AppNotification | null } | { ok: false; reason: 'db_error' }
	> {
		try {
			const notification = await this.repo.getAppNotification();
			if (!notification?.enabled) return { ok: true, notification: null };
			return {
				ok: true,
				notification: {
					version: notification.version,
					type: notification.type as AppNotification['type'],
					content: notification.content
				}
			};
		} catch {
			return { ok: false, reason: 'db_error' };
		}
	}
}
