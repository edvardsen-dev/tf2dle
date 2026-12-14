import { describe, expect, it, vi } from 'vitest';

// The client bindings build image URLs from SvelteKit's env, which only exists inside the dev server.
vi.mock('$app/env', () => ({ dev: true }));
vi.mock('$app/env/public', () => ({ PUBLIC_CDN_URL: '' }));
import { emptyProgress } from '#lib/features/games/common/progress.ts';
import { RestoreProgressService } from '#lib/features/games/restore-progress/service.ts';
import { LocalProgressRepository } from '#lib/features/games/repositories/progress.local-storage.ts';
import { ClearStatisticsService } from '#lib/features/games/clear-statistics/service.ts';
import { cosmeticConfig, unusualConfig, mapConfig, weaponTwoConfig, weaponConfig, warpaintConfig } from '#lib/features/games/record-guess/client-bindings.ts';

const day = '2026-10-19';
const at = `${day}T12:00:00Z`;
const clue = { text: 'Clue', variant: 'neutral' as const };

describe('restoring legacy progress at UTC day boundaries', () => {
	it.each([
		['won', '2026-10-19T00:00:00Z', 4, true, true],
		['won', '2026-10-18T23:59:59Z', 4, false, false],
		['won', '2026-10-17T23:59:59Z', 0, false, false],
		['guessed', '2026-10-19T01:00:00Z', 0, false, true],
		['guessed', '2026-10-18T23:59:59Z', 0, false, false]
	] as const)('%s at %s', (event, date, streak, won, sameDay) => {
		const saved = { guesses: [{ name: 'Old', correct: event === 'won' }], lastEvent: { event, date }, streak: 4, stats: [null, 2], history: [{ v: 1 as const, day: '2026-10-18', answer: 'Old', guesses: ['Old'], won: true, firstGuessAt: '2026-10-18T10:00:00Z', finishedAt: '2026-10-18T10:00:00Z' }], extra: { series: 'Old' } };
		const restored = new RestoreProgressService().execute(saved, day, { series: null });
		expect(restored.won).toBe(won);
		expect(restored.progress.streak).toBe(streak);
		expect(restored.progress.stats).toEqual([null, 2]);
		expect(restored.progress.history).toBe(saved.history);
		expect(restored.progress.guesses).toHaveLength(sameDay ? 1 : 0);
		expect(restored.progress.extra).toEqual({ series: sameDay ? 'Old' : null });
	});
	it('resets day-specific extra state with no event, without losing statistics', () => {
		const result = new RestoreProgressService().execute({ ...emptyProgress({ usedBy: 'Scout' }), stats: [2] }, day, { usedBy: null });
		expect(result.progress.extra).toEqual({ usedBy: null });
		expect(result.progress.stats).toEqual([2]);
	});
});

it('keeps Weapon 2 names, timestamp-free guesses and separate clues in the legacy keys', () => {
	localStorage.clear();
	localStorage.setItem('weapon_2_guesses', JSON.stringify([{ name: 'First', correct: false }]));
	localStorage.setItem('weapon_2_last_event', JSON.stringify({ event: 'guessed', date: at }));
	localStorage.setItem('weapon_2_clues', JSON.stringify([clue]));
	localStorage.setItem('weapon_2_stats', '[null,2]');
	const repository = new LocalProgressRepository(localStorage, 'weapon_2', weaponTwoConfig.extraKeys);
	const saved = repository.read({ clues: [], correctWeapon: null });
	const next = weaponTwoConfig.record.execute(saved as Parameters<typeof weaponTwoConfig.record.execute>[0], { name: 'Answer', correct: true, guessedAt: at, attributes: [clue] }, 'Answer', day);
	repository.save(next, true);
	expect(JSON.parse(localStorage.getItem('weapon_2_guesses')!)).toEqual([{ name: 'Answer', correct: true }, { name: 'First', correct: false }]);
	expect(JSON.parse(localStorage.getItem('weapon_2_stats')!)).toEqual([null, 3]);
	expect(JSON.parse(localStorage.getItem('weapon_2_correct_weapon')!)).toBe('Answer');
	expect(localStorage.getItem('weapon-2_guesses')).toBeNull();
	new ClearStatisticsService(repository).execute();
	expect(localStorage.getItem('weapon_2_stats')).toBeNull();
	expect(localStorage.getItem('weapon_2_guesses')).not.toBeNull();
});

it('stores map feedback without flattening its nested name and saves the revealed label', () => {
	const result = { correct: true, guessedAt: at, name: { value: 'Dustbowl', status: 'correct' as const }, thumbnail: 'dustbowl', gameModes: { status: 'correct' as const, value: ['Attack/Defend'] }, releaseDate: { status: 'correct' as const, value: 2007 } };
	const next = mapConfig.record.execute(emptyProgress({ mapName: '' }), result, 'Dustbowl', day);
	expect(next.guesses[0]).toBe(result);
	expect(next.extra.mapName).toBe('Dustbowl');
});

it('retains cosmetic and unusual clues when later responses omit them', () => {
	expect(cosmeticConfig.record.execute(emptyProgress({ usedBy: 'Scout' }), { name: 'Hat', thumbnail: 'hat', correct: false, guessedAt: at }, 'Hat', day).extra.usedBy).toBe('Scout');
	expect(unusualConfig.record.execute(emptyProgress({ series: 'One' }), { name: 'Effect', thumbnail: 'effect', correct: false, guessedAt: at }, 'Effect', day).extra.series).toBe('One');
});

it('records Weapon and Warpaint responses intact and increments a sparse win histogram once', () => {
	const weapon = { correct: true, guessedAt: at, name: 'Weapon', numberOfCorrectGuesses: 3, releaseDate: { status: 'correct' as const, value: 2007 }, usedBy: { status: 'correct' as const, value: ['Scout'] }, slot: { status: 'correct' as const, value: ['Primary'] }, magazineSize: { status: 'correct' as const, value: '6' }, qualities: { status: 'correct' as const, value: ['Unique'] } };
	const won = weaponConfig.record.execute(emptyProgress({}), weapon, weapon.name, day);
	expect(won.guesses[0]).toBe(weapon);
	expect(won.stats).toEqual([1]);
	expect(weaponConfig.record.execute(won, weapon, weapon.name, day)).toBe(won);
	const paint = { correct: false, guessedAt: at, name: 'Paint', thumbnail: 'paint', shortlist: [{ name: 'Answer', ruledOut: false }], collection: 'Collection', feedback: { collection: { value: 'Collection', status: 'correct' as const }, grade: { value: 'Grade', status: 'incorrect' as const } } };
	expect(warpaintConfig.record.execute(emptyProgress({}), paint, paint.name, day).guesses[0]).toBe(paint);
});

it('does not create statistics for an accepted wrong guess and propagates storage failures', () => {
	const storage = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() };
	const repo = new LocalProgressRepository(storage, 'cosmetic', cosmeticConfig.extraKeys);
	repo.save(emptyProgress({ usedBy: null }), false);
	expect(storage.setItem.mock.calls.map(call => call[0])).not.toContain('cosmetic_stats');
	storage.setItem.mockImplementation(() => { throw new Error('Quota'); });
	expect(() => repo.save(emptyProgress({ usedBy: null }), true)).toThrow('Quota');
});

describe('daily history', () => {
	const guess = (name: string, correct: boolean, guessedAt = at) => ({ name, thumbnail: name, correct, guessedAt });
	const record = (progress: ReturnType<typeof emptyProgress<never, { usedBy: string | null }>>, name: string, correct: boolean, onDay = day, guessedAt = at) =>
		cosmeticConfig.record.execute(progress as never, guess(name, correct, guessedAt), name, onDay) as typeof progress;

	it('creates an entry on the first guess, extends it and fills the win', () => {
		const first = record(emptyProgress({ usedBy: null }), 'Hat', false, day, `${day}T08:00:00Z`);
		expect(first.history).toEqual([{ v: 1, day, answer: null, guesses: ['Hat'], won: false, firstGuessAt: `${day}T08:00:00Z`, finishedAt: null }]);
		const won = record(first, 'Cap', true, day, `${day}T09:00:00Z`);
		expect(won.history).toEqual([{ v: 1, day, answer: 'Cap', guesses: ['Hat', 'Cap'], won: true, firstGuessAt: `${day}T08:00:00Z`, finishedAt: `${day}T09:00:00Z` }]);
		expect(record({ ...won, lastEvent: null }, 'Other', false).history).toBe(won.history);
	});

	it('starts a new entry on a new day and keeps an unfinished day as a loss', () => {
		const lost = record(emptyProgress({ usedBy: null }), 'Hat', false, '2026-10-18');
		const next = record({ ...lost, guesses: [], lastEvent: null }, 'Cap', true);
		expect(next.history.map(e => [e.day, e.won])).toEqual([['2026-10-18', false], [day, true]]);
	});

	it('caps the history at the newest 400 entries', () => {
		const old = Array.from({ length: 400 }, (_, i) => ({ v: 1 as const, day: `old-${i}`, answer: 'A', guesses: ['A'], won: true, firstGuessAt: at, finishedAt: at }));
		const next = record({ ...emptyProgress({ usedBy: null }), history: old }, 'Hat', false);
		expect(next.history).toHaveLength(400);
		expect(next.history[0].day).toBe('old-1');
		expect(next.history.at(-1)!.day).toBe(day);
	});

	it('round-trips through storage, ignores broken values and is removed by clearing statistics', () => {
		localStorage.clear();
		const repository = new LocalProgressRepository(localStorage, 'cosmetic', cosmeticConfig.extraKeys);
		const next = record(emptyProgress({ usedBy: null }), 'Hat', true);
		repository.save(next as never, true);
		expect(repository.read({ usedBy: null }).history).toEqual(next.history);
		localStorage.setItem('cosmetic_history', '{broken');
		expect(repository.read({ usedBy: null }).history).toEqual([]);
		localStorage.setItem('cosmetic_history', JSON.stringify([{ nope: true }, next.history[0]]));
		expect(repository.read({ usedBy: null }).history).toEqual(next.history);
		new ClearStatisticsService(repository).execute();
		expect(localStorage.getItem('cosmetic_history')).toBeNull();
	});
});
