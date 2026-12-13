import type { PrismaClient } from '#lib/server/generated/prisma/client.ts';
import type { NotificationRecord, NotificationUpdate } from '#lib/features/notifications/contracts.ts';

const APP_NOTIFICATION_ID = 1;

export function createNotificationRepository(db: Pick<PrismaClient, 'appNotification'>) {
	return {
		async getAppNotification(): Promise<NotificationRecord | null> {
			return db.appNotification.findUnique({ where: { id: APP_NOTIFICATION_ID } });
		},

		async update(type: NotificationUpdate['type'], content: string): Promise<void> {
			await db.appNotification.upsert({
				where: { id: APP_NOTIFICATION_ID },
				update: { type, content },
				create: {
					id: APP_NOTIFICATION_ID,
					version: 1,
					enabled: false,
					type,
					content
				}
			});
		},

		async setEnabledState(enabled: boolean): Promise<void> {
			await db.appNotification.update({
				where: { id: APP_NOTIFICATION_ID },
				data: { enabled, ...(enabled ? { version: { increment: 1 } } : {}) }
			});
		}
	};
}
