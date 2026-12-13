import { db } from '#lib/server/prisma.ts';
import { createNotificationRepository } from '#lib/features/notifications/repositories/notification.prisma.server.ts';
import { GetPublicNotificationService } from '#lib/features/notifications/get-public/service.server.ts';

export const getPublicNotification = new GetPublicNotificationService(
	createNotificationRepository(db)
);
