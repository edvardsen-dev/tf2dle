import { signAdminSessionTimestamp, safeCompare } from '#lib/features/admin-session/crypto.server.ts';
import { VerifyAdminSessionService } from '#lib/features/admin-session/verify/service.server.ts';

export const verifyAdminSession = new VerifyAdminSessionService({
	now: () => Date.now(),
	sign: signAdminSessionTimestamp,
	compare: safeCompare
});
