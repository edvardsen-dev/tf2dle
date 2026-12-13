import { db } from '#lib/server/prisma.ts';
import { createNotificationRepository } from '#lib/features/notifications/repositories/notification.prisma.server.ts';
import { UpdateNotificationService } from '#lib/features/notifications/update/service.server.ts';

export const updateNotification = new UpdateNotificationService(createNotificationRepository(db));
