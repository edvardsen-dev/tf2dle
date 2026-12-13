import type { Progress } from '#lib/features/games/common/progress.ts';

export class RestoreProgressService<G, E> {
	execute(saved: Progress<G, E>, day: string, initialExtra: E) {
		const eventDay = saved.lastEvent?.date.slice(0, 10);
		const yesterday = new Date(`${day}T00:00:00Z`);
		yesterday.setUTCDate(yesterday.getUTCDate() - 1);
		const won = saved.lastEvent?.event === 'won';
		const sameDay = eventDay === day;
		return {
			progress: {
				...saved,
				guesses: sameDay ? saved.guesses : [],
				lastEvent: sameDay ? saved.lastEvent : null,
				streak: won && (sameDay || eventDay === yesterday.toISOString().slice(0, 10)) ? saved.streak : 0,
				extra: sameDay ? saved.extra : initialExtra
			},
			won: sameDay && won
		};
	}
}
