import type { NotificationLevel } from '#lib/types.ts';

export interface NotificationRecord {
	id: number;
	version: number;
	enabled: boolean;
	type: string;
	content: string;
}

export interface NotificationUpdate {
	type: NotificationLevel;
	content: string;
}
