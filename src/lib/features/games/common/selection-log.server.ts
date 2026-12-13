import LogService from '#lib/server/services/LogService.ts';

export function logSelection(event: string, message: string): void {
	void LogService.log(event, message).catch((error: unknown) => {
		console.error('Could not log daily selection', error);
	});
}
