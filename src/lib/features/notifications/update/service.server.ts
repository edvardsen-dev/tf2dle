import type { NotificationRecord, NotificationUpdate } from '#lib/features/notifications/contracts.ts';

interface Repository {
	getAppNotification(): Promise<NotificationRecord | null>;
	update(type: NotificationUpdate['type'], content: string): Promise<void>;
}

export class UpdateNotificationService {
	constructor(private readonly repo: Repository) {}
	async execute(
		input: NotificationUpdate
	): Promise<{ ok: true } | { ok: false; reason: 'db_error' | 'notification_enabled' }> {
		try {
			if ((await this.repo.getAppNotification())?.enabled)
				return { ok: false, reason: 'notification_enabled' };
			await this.repo.update(input.type, input.content);
			return { ok: true };
		} catch {
			return { ok: false, reason: 'db_error' };
		}
	}
}
