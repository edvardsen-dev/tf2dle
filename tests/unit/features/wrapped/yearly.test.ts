import { describe, expect, it } from 'vitest';
import type { HistoryEntry } from '#lib/features/games/common/progress.ts';
import {
	buildYearlyShareText,
	buildYearlyWrapped,
	clearSnapshots,
	loadYearlyWrapped,
	snapshotKey
} from '#lib/features/wrapped/yearly.ts';

const modes = [
	{ mode: 'weapon', name: 'Weapon', prefix: 'weapon' },
	{ mode: 'map', name: 'Map', prefix: 'map' }
];

function entry(day: string, guesses: string[], won = true, firstGuessAt = `${day}T09:00:00Z`): HistoryEntry {
	return {
		v: 1, day, guesses, won, firstGuessAt,
		answer: won ? guesses.at(-1)! : null,
		finishedAt: won ? `${day}T09:05:00Z` : null
	};
}

function memory(values: Record<string, unknown> = {}) {
	const data = new Map(Object.entries(values).map(([key, value]) => [key, JSON.stringify(value)]));
	return {
		data,
		getItem: (key: string) => data.get(key) ?? null,
		setItem: (key: string, value: string) => void data.set(key, value),
		removeItem: (key: string) => void data.delete(key),
		key: (index: number) => [...data.keys()][index] ?? null,
		get length() { return data.size; }
	};
}

describe('buildYearlyWrapped', () => {
	it('is empty for a year with no history', () => {
		const summary = buildYearlyWrapped(memory({ weapon_history: [entry('2026-05-01', ['A'])] }), modes, 2027);
		expect(summary).toMatchObject({ daysPlayed: 0, totalWins: 0, winRate: null, favourite: null, nemesis: null });
		expect(summary.playerClass.name).toBe('Civilian');
	});

	it('counts only the chosen year, including losses and unfinished guesses', () => {
		const summary = buildYearlyWrapped(memory({
			weapon_history: [
				entry('2026-12-31', ['Old']),
				entry('2027-01-01', ['Shotgun', 'Scattergun']),
				entry('2027-01-02', ['Bat', 'Minigun'], false)
			],
			map_history: [entry('2027-01-01', ['Dustbowl'])]
		}), modes, 2027);
		expect(summary).toMatchObject({
			daysPlayed: 2, totalWins: 2, losses: 1, totalGuesses: 5, averageGuesses: 1.5, modesPlayed: 2
		});
		expect(summary.winRate).toBeCloseTo(2 / 3);
		expect(summary.distribution).toEqual([1, 1]);
		expect(summary.favourite?.mode).toBe('weapon');
		expect(summary.firstTries).toEqual([{ mode: 'Map', answer: 'Dustbowl', day: '2027-01-01' }]);
		expect(summary.perfectDays).toBe(1);
		expect(summary.calendar['2027-01-02']).toEqual({ played: 1, won: 0 });
	});

	it('finds the longest streak across modes and per mode, broken by a day without a win', () => {
		const summary = buildYearlyWrapped(memory({
			weapon_history: ['2027-03-01', '2027-03-02', '2027-03-03'].map((day) => entry(day, ['A'])),
			map_history: [entry('2027-03-04', ['B']), entry('2027-03-05', ['C'], false), entry('2027-03-06', ['D'])]
		}), modes, 2027);
		expect(summary.longestStreak).toBe(4);
		expect(summary.bestModeStreak).toEqual({ mode: 'Weapon', days: 3 });
	});

	it('picks a nemesis, a comfort pick, the busiest month and weekday', () => {
		const summary = buildYearlyWrapped(memory({
			weapon_history: [
				entry('2027-02-01', ['Bat', 'Axe']),
				entry('2027-02-08', ['Bat', 'Saw', 'Knife', 'Huntsman']),
				entry('2027-06-15', ['Bat'])
			]
		}), modes, 2027);
		expect(summary.nemesis).toEqual({ mode: 'Weapon', answer: 'Huntsman', guesses: 4, day: '2027-02-08' });
		expect(summary.comfortPick).toEqual({ name: 'Bat', count: 3 });
		expect(summary.busiestMonth).toEqual({ month: 1, days: 2 });
		expect(summary.busiestWeekday).toEqual({ weekday: 1, days: 2 });
	});

	it('names no nemesis or comfort pick from first-try wins only', () => {
		const summary = buildYearlyWrapped(memory({ weapon_history: [entry('2027-02-01', ['A'])] }), modes, 2027);
		expect(summary.nemesis).toBeNull();
		expect(summary.comfortPick).toBeNull();
		expect(summary.playerClass.name).toBe('Recruit');
	});

	it('ignores broken history', () => {
		const storage = memory();
		storage.data.set('weapon_history', '{broken');
		expect(buildYearlyWrapped(storage, modes, 2027).daysPlayed).toBe(0);
	});
});

describe('Wrapped snapshots', () => {
	const now = new Date('2027-12-10T12:00:00Z');

	it('saves the first view and keeps showing it after more games are played', () => {
		const storage = memory({ weapon_history: [entry('2027-12-01', ['A'])] });
		const first = loadYearlyWrapped(storage, modes, 2027, now);
		expect(first.summary.totalWins).toBe(1);
		storage.data.set('weapon_history', JSON.stringify([entry('2027-12-01', ['A']), entry('2027-12-11', ['B'])]));
		const later = loadYearlyWrapped(storage, modes, 2027, new Date('2027-12-20T12:00:00Z'));
		expect(later).toEqual(first);
		expect(later.takenAt).toBe(now.toISOString());
	});

	it('does not save a year with no data, so playing later still fills it in', () => {
		const storage = memory();
		expect(loadYearlyWrapped(storage, modes, 2027, now).summary.daysPlayed).toBe(0);
		expect(storage.getItem(snapshotKey(2027))).toBeNull();
		storage.data.set('weapon_history', JSON.stringify([entry('2027-12-11', ['A'])]));
		expect(loadYearlyWrapped(storage, modes, 2027, now).summary.daysPlayed).toBe(1);
	});

	it('rebuilds a broken or other-year snapshot, and still works when saving fails', () => {
		const storage = memory({ weapon_history: [entry('2027-12-01', ['A'])] });
		storage.data.set(snapshotKey(2027), '{broken');
		expect(loadYearlyWrapped(storage, modes, 2027, now).summary.totalWins).toBe(1);
		storage.setItem = () => { throw new Error('Quota'); };
		storage.data.delete(snapshotKey(2027));
		expect(loadYearlyWrapped(storage, modes, 2027, now).summary.totalWins).toBe(1);
	});

	it('clears every saved snapshot and nothing else', () => {
		const storage = memory({ [snapshotKey(2027)]: {}, [snapshotKey(2028)]: {}, weapon_history: [] });
		clearSnapshots(storage);
		expect([...storage.data.keys()]).toEqual(['weapon_history']);
	});
});

it('shares the year without naming answers', () => {
	const summary = buildYearlyWrapped(memory({
		weapon_history: [entry('2027-03-01', ['Secret']), entry('2027-03-02', ['Hidden', 'Answer'])]
	}), modes, 2027);
	const text = buildYearlyShareText(summary, 'https://tf2dle.com/wrapped');
	expect(text).toContain('My TF2DLE Wrapped 2027');
	expect(text).toContain('2 days played');
	expect(text).toContain('100% win rate');
	expect(text).toContain('2-day streak');
	expect(text).not.toMatch(/Secret|Hidden|Answer/);
});
