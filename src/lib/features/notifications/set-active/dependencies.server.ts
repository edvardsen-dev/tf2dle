import { db } from '#lib/server/prisma.ts';
import { createNotificationRepository } from '#lib/features/notifications/repositories/notification.prisma.server.ts';
import { SetNotificationActiveService } from '#lib/features/notifications/set-active/service.server.ts';

export const setNotificationActive = new SetNotificationActiveService(
	createNotificationRepository(db)
);
