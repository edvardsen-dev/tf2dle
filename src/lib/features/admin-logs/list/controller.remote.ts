import { getRequestEvent, query } from '$app/server';
import { requireAdmin } from '#lib/features/admin-session/controller.server.ts';
import { listAdminLogsService } from '#lib/features/admin-logs/list/dependencies.server.ts';
import { logsInputSchema } from '#lib/features/admin-logs/list/input-schema.server.ts';

export const listAdminLogs = query(logsInputSchema, (input) => {
	requireAdmin(getRequestEvent().cookies);
	return listAdminLogsService.execute(input);
});
