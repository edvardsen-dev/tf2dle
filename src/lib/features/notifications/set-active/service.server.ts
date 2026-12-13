import type { NotificationRecord } from '#lib/features/notifications/contracts.ts';

interface Repository {
	getAppNotification(): Promise<NotificationRecord | null>;
	setEnabledState(enabled: boolean): Promise<void>;
}

export class SetNotificationActiveService {
	constructor(private readonly repo: Repository) {}
	async execute(input: {
		enabled: boolean;
	}): Promise<{ ok: true } | { ok: false; reason: 'db_error' | 'not_found' }> {
		try {
			if (!(await this.repo.getAppNotification())) return { ok: false, reason: 'not_found' };
			await this.repo.setEnabledState(input.enabled);
			return { ok: true };
		} catch {
			return { ok: false, reason: 'db_error' };
		}
	}
}
