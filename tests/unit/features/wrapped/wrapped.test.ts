import { describe, expect, it } from 'vitest';
import {
	buildWrapped,
	buildWrappedShareText,
	isWrappedSeason,
	wrappedYear
} from '#lib/features/wrapped/wrapped.ts';

const modes = [
	{ mode: 'weapon', name: 'Weapon', prefix: 'weapon' },
	{ mode: 'map', name: 'Map', prefix: 'map' },
	{ mode: 'unusual', name: 'Unusual', prefix: 'unusual' }
];
const today = '2026-12-13';

function storage(values: Record<string, unknown>) {
	return { getItem: (key: string) => (key in values ? JSON.stringify(values[key]) : null) };
}

describe('buildWrapped', () => {
	it('returns an empty summary when nothing is saved', () => {
		const summary = buildWrapped(storage({}), modes, today);
		expect(summary.totalWins).toBe(0);
		expect(summary.favourite).toBeNull();
		expect(summary.averageGuesses).toBeNull();
		expect(summary.playerClass.name).toBe('Civilian');
	});

	it('adds up wins, guesses and the combined distribution across modes', () => {
		const summary = buildWrapped(
			storage({ weapon_stats: [1, null, 2], map_stats: [null, 5] }),
			modes,
			today
		);
		expect(summary.totalWins).toBe(8);
		expect(summary.totalGuesses).toBe(1 + 6 + 10);
		expect(summary.distribution).toEqual([1, 5, 2]);
		expect(summary.firstTryWins).toBe(1);
		expect(summary.modesPlayed).toBe(2);
		expect(summary.favourite?.mode).toBe('map');
		expect(summary.bestMode?.mode).toBe('map');
		expect(summary.toughestMode?.mode).toBe('weapon');
		expect(summary.hardestWin).toMatchObject({ guesses: 3, mode: { mode: 'weapon' } });
	});

	it('skips best and toughest mode with only one mode played', () => {
		const summary = buildWrapped(storage({ map_stats: [2, 3] }), modes, today);
		expect(summary.bestMode).toBeNull();
		expect(summary.toughestMode).toBeNull();
	});

	it('ignores broken saved values', () => {
		const broken = {
			getItem: (key: string) =>
				key === 'weapon_stats' ? '{oops' : key === 'map_stats' ? '[-1, "x", 2]' : null
		};
		const summary = buildWrapped(broken, modes, today);
		expect(summary.totalWins).toBe(2);
		expect(summary.distribution).toEqual([0, 0, 2]);
	});

	it.each([
		['2026-12-13T08:00:00Z', 'won', 6],
		['2026-12-12T23:59:59Z', 'won', 6],
		['2026-12-11T12:00:00Z', 'won', 0],
		['2026-12-13T08:00:00Z', 'guessed', 0]
	])('counts a streak last saved at %s (%s) as %i', (date, event, expected) => {
		const summary = buildWrapped(
			storage({ map_stats: [1], map_streak: 6, map_last_event: { event, date } }),
			modes,
			today
		);
		expect(summary.bestStreak?.streak ?? 0).toBe(expected);
	});

	it('picks a class from the numbers', () => {
		const sniper = buildWrapped(storage({ weapon_stats: [5, 5, 5] }), modes, today);
		expect(sniper.playerClass.name).toBe('Sniper');
		const heavy = buildWrapped(storage({ weapon_stats: [0, 0, 0, 0, 0, 0, 6] }), modes, today);
		expect(heavy.playerClass.name).toBe('Heavy');
	});
});

describe('buildWrapped with little data', () => {
	it('handles a single first-try win', () => {
		const summary = buildWrapped(storage({ map_stats: [1] }), modes, today);
		expect(summary).toMatchObject({
			totalWins: 1,
			modesPlayed: 1,
			firstTryWins: 1,
			averageGuesses: 1
		});
		expect(summary.favourite?.mode).toBe('map');
		expect(summary.hardestWin).toMatchObject({ guesses: 1 });
		expect(summary.bestStreak).toBeNull();
		expect(summary.playerClass.name).toBe('Recruit');
	});

	it('gives a real class from five wins', () => {
		const summary = buildWrapped(storage({ map_stats: [null, 5] }), modes, today);
		expect(summary.playerClass.name).toBe('Scout');
	});

	it('names no best or toughest mode when two modes have the same average', () => {
		const summary = buildWrapped(
			storage({ weapon_stats: [null, 1], map_stats: [1, null, 1] }),
			modes,
			today
		);
		expect(summary.bestMode).toBeNull();
		expect(summary.toughestMode).toBeNull();
	});

	it('treats stats with only empty buckets as no data', () => {
		const summary = buildWrapped(storage({ map_stats: [null, 0] }), modes, today);
		expect(summary.totalWins).toBe(0);
		expect(summary.modesPlayed).toBe(0);
	});
});

describe('buildWrappedShareText', () => {
	it('summarises the year without answers', () => {
		const summary = buildWrapped(storage({ weapon_stats: [1, 1] }), modes, today);
		expect(buildWrappedShareText(summary, 2026, 'https://tf2dle.com/wrapped')).toBe(
			[
				'My TF2DLE Wrapped 2026',
				'🏆 2 wins',
				'⭐ Favourite mode: Weapon',
				'🎯 1 first-try win',
				'📊 1.5 guesses per win',
				'🎩 Class: Recruit',
				'https://tf2dle.com/wrapped'
			].join('\n')
		);
	});
});

describe('isWrappedSeason', () => {
	it.each([
		['2026-11-30T23:59:59Z', false],
		['2026-12-01T00:00:00Z', true],
		['2026-12-31T23:59:59Z', true],
		['2027-01-01T00:00:00Z', false],
		['2027-06-15T12:00:00Z', false],
		['2027-12-01T00:00:00Z', true]
	])('at %s is %s', (date, expected) => {
		expect(isWrappedSeason(new Date(date))).toBe(expected);
	});

	it('uses the UTC year', () => {
		expect(wrappedYear(new Date('2026-12-31T23:59:59Z'))).toBe(2026);
	});
});
