import { ADMIN_COOKIE_MAX_AGE } from '#lib/features/admin-session/contracts.ts';

interface Dependencies {
	now: () => number;
	sign: (timestamp: string, password: string) => string;
	compare: (actual: string | undefined | null, expected: string | undefined | null) => boolean;
}

export class VerifyAdminSessionService {
	constructor(private readonly deps: Dependencies) {}
	execute(input: { token: string | undefined; password: string | null }) {
		if (!input.password) return false;
		const [timestamp, signature] = input.token?.split('.') ?? [];
		const issuedAt = Number(timestamp);
		if (!timestamp || !signature || !Number.isInteger(issuedAt)) return false;
		const now = this.deps.now();
		if (issuedAt > now || now - issuedAt > ADMIN_COOKIE_MAX_AGE * 1000) return false;
		return this.deps.compare(signature, this.deps.sign(timestamp, input.password));
	}
}
