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
		const saved = { guesses: [{ name: 'Old', correct: event === 'won' }], lastEvent: { event, date }, streak: 4, stats: [null, 2], extra: { series: 'Old' } };
		const restored = new RestoreProgressService().execute(saved, day, { series: null });
		expect(restored.won).toBe(won);
		expect(restored.progress.streak).toBe(streak);
		expect(restored.progress.stats).toEqual([null, 2]);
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
	const next = weaponTwoConfig.record.execute(saved as Parameters<typeof weaponTwoConfig.record.execute>[0], { name: 'Answer', correct: true, guessedAt: at, attributes: [clue] }, 'Answer');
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
	const next = mapConfig.record.execute(emptyProgress({ mapName: '' }), result, 'Dustbowl');
	expect(next.guesses[0]).toBe(result);
	expect(next.extra.mapName).toBe('Dustbowl');
});

it('retains cosmetic and unusual clues when later responses omit them', () => {
	expect(cosmeticConfig.record.execute(emptyProgress({ usedBy: 'Scout' }), { name: 'Hat', thumbnail: 'hat', correct: false, guessedAt: at }, 'Hat').extra.usedBy).toBe('Scout');
	expect(unusualConfig.record.execute(emptyProgress({ series: 'One' }), { name: 'Effect', thumbnail: 'effect', correct: false, guessedAt: at }, 'Effect').extra.series).toBe('One');
});

it('records Weapon and Warpaint responses intact and increments a sparse win histogram once', () => {
	const weapon = { correct: true, guessedAt: at, name: 'Weapon', numberOfCorrectGuesses: 3, releaseDate: { status: 'correct' as const, value: 2007 }, usedBy: { status: 'correct' as const, value: ['Scout'] }, slot: { status: 'correct' as const, value: ['Primary'] }, magazineSize: { status: 'correct' as const, value: '6' }, qualities: { status: 'correct' as const, value: ['Unique'] } };
	const won = weaponConfig.record.execute(emptyProgress({}), weapon, weapon.name);
	expect(won.guesses[0]).toBe(weapon);
	expect(won.stats).toEqual([1]);
	expect(weaponConfig.record.execute(won, weapon, weapon.name)).toBe(won);
	const paint = { correct: false, guessedAt: at, name: 'Paint', thumbnail: 'paint', shortlist: [{ name: 'Answer', ruledOut: false }], collection: 'Collection', feedback: { collection: { value: 'Collection', status: 'correct' as const }, grade: { value: 'Grade', status: 'incorrect' as const } } };
	expect(warpaintConfig.record.execute(emptyProgress({}), paint, paint.name).guesses[0]).toBe(paint);
});

it('does not create statistics for an accepted wrong guess and propagates storage failures', () => {
	const storage = { getItem: vi.fn(() => null), setItem: vi.fn(), removeItem: vi.fn() };
	const repo = new LocalProgressRepository(storage, 'cosmetic', cosmeticConfig.extraKeys);
	repo.save(emptyProgress({ usedBy: null }), false);
	expect(storage.setItem.mock.calls.map(call => call[0])).not.toContain('cosmetic_stats');
	storage.setItem.mockImplementation(() => { throw new Error('Quota'); });
	expect(() => repo.save(emptyProgress({ usedBy: null }), true)).toThrow('Quota');
});
