export class CreateAdminSessionService {
	constructor(
		private readonly deps: {
			now: () => number;
			sign: (timestamp: string, password: string) => string;
		}
	) {}
	execute(password: string) {
		const timestamp = String(this.deps.now());
		return `${timestamp}.${this.deps.sign(timestamp, password)}`;
	}
}
