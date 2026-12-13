import type { AdminAppNotification } from '#lib/types.ts';
import type { NotificationRecord } from '#lib/features/notifications/contracts.ts';

export class GetAdminNotificationService {
	constructor(
		private readonly repo: { getAppNotification(): Promise<NotificationRecord | null> }
	) {}
	async execute(): Promise<
		{ ok: true; data: AdminAppNotification | null } | { ok: false; reason: 'db_error' }
	> {
		try {
			const notification = await this.repo.getAppNotification();
			return { ok: true, data: notification as AdminAppNotification | null };
		} catch {
			return { ok: false, reason: 'db_error' };
		}
	}
}
