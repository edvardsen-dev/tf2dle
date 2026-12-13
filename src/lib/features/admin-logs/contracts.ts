export interface LogEntry {
	id: number;
	createdAt: string;
	event: string;
	message: string;
}

export interface LogsPage {
	items: LogEntry[];
	nextCursor: number | null;
	hasMore: boolean;
}
