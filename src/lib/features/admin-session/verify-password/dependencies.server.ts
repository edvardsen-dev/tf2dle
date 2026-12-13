import { safeCompare } from '#lib/features/admin-session/crypto.server.ts';
import { VerifyAdminPasswordService } from '#lib/features/admin-session/verify-password/service.server.ts';

export const verifyAdminPassword = new VerifyAdminPasswordService(safeCompare);
