import { db } from '#lib/server/prisma.ts';
import { createNotificationRepository } from '#lib/features/notifications/repositories/notification.prisma.server.ts';
import { GetAdminNotificationService } from '#lib/features/notifications/get-admin/service.server.ts';

export const getAdminNotification = new GetAdminNotificationService(
	createNotificationRepository(db)
);
