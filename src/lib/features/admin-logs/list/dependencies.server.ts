import { db } from '#lib/server/prisma.ts';
import { createLogsRepository } from '#lib/features/admin-logs/repositories/logs.prisma.server.ts';
import { ListAdminLogsService } from '#lib/features/admin-logs/list/service.server.ts';

export const listAdminLogsService = new ListAdminLogsService(createLogsRepository(db));
