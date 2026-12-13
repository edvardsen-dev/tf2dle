import { signAdminSessionTimestamp } from '#lib/features/admin-session/crypto.server.ts';
import { CreateAdminSessionService } from '#lib/features/admin-session/create/service.server.ts';

export const createAdminSession = new CreateAdminSessionService({
	now: () => Date.now(),
	sign: signAdminSessionTimestamp
});
