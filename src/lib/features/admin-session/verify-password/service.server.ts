export class VerifyAdminPasswordService {
	constructor(
		private readonly compare: (
			actual: string | null | undefined,
			expected: string | null | undefined
		) => boolean
	) {}
	execute(input: { password: string; expected: string | null }) {
		return this.compare(input.password, input.expected);
	}
}
