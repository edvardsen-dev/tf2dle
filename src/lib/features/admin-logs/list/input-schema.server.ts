type LogsInput = { limit?: string | number | null; afterId?: string | number | null };

export const logsInputSchema = {
	'~standard': {
		version: 1 as const,
		vendor: 'tf2dle',
		types: undefined as { input: LogsInput; output: LogsInput } | undefined,
		validate(value: unknown): { value: LogsInput } | { issues: Array<{ message: string }> } {
			if (!value || typeof value !== 'object' || Array.isArray(value)) {
				return { issues: [{ message: 'Expected log pagination options.' }] };
			}
			for (const [key, field] of Object.entries(value)) {
				if (
					!['limit', 'afterId'].includes(key) ||
					(field !== undefined &&
						field !== null &&
						typeof field !== 'string' &&
						typeof field !== 'number')
				) {
					return { issues: [{ message: 'Invalid log pagination option.' }] };
				}
			}
			return { value: value as LogsInput };
		}
	}
};
