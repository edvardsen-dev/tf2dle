// @vitest-environment node
import { expect, it } from 'vitest';
import { compareCosmetic } from '#lib/features/games/submit-guess/cosmetic.server.ts';
import { compareUnusual } from '#lib/features/games/submit-guess/unusual.server.ts';
import { compareWeapon, weaponReleaseYear } from '#lib/features/games/submit-guess/weapon.server.ts';
import { compareWeaponTwo } from '#lib/features/games/submit-guess/weapon-two.server.ts';
import { compareMap } from '#lib/features/games/submit-guess/map.server.ts';
import { compareWarpaint, warpaintClues } from '#lib/features/games/submit-guess/warpaint.server.ts';
import { selectCosmetic } from '#lib/features/games/cosmetic/select-answer.server.ts';
import { selectUnusual } from '#lib/features/games/unusual/select-answer.server.ts';
import { selectWeaponTwo } from '#lib/features/games/weapon-two/select-answer.server.ts';
import { selectMap } from '#lib/features/games/map/select-answer.server.ts';
import { getRandomItem } from '#lib/common/random.server.ts';
import { firstItem, weapon, paint } from './fixtures';

it('selects quarter-turn metadata and preserves the item selector contract', () => {
	expect(selectCosmetic([{ name: 'Hat', image: 'hat', usedBy: 'Scout' }], firstItem)).toEqual({
		name: 'Hat',
		thumbnail: 'hat',
		usedBy: 'Scout',
		rotation: 0
	});
	expect(
		selectUnusual([{ name: 'Effect', image: 'effect', series: 'One', type: '' }], (items) =>
			items.at(-1)!
		)
	).toEqual({ name: 'Effect', thumbnail: 'effect', series: 'One', rotation: 270 });
	expect(() => getRandomItem([])).toThrow('Cannot select a random item from an empty list');
	const only = { name: 'Only' };
	expect(getRandomItem([only])).toBe(only);
});

it.each([8, 9, 10])(
	'Cosmetic and Unusual reveal catalog clues at attempt %i with stored fallbacks',
	(attempt) => {
		const input = { guess: 'Other', numberOfGuesses: attempt };
		const cosmetic = {
			name: 'Answer',
			thumbnail: 'old',
			usedBy: 'stored class',
			rotation: 0,
			hasWon: 0
		};
		const unusual = {
			name: 'Answer',
			thumbnail: 'old',
			series: 'stored series',
			rotation: 0,
			hasWon: 0
		};
		const catalogCosmetic = [{ name: 'Answer', image: 'new', usedBy: 'catalog class' }];
		const catalogUnusual = [{ name: 'Answer', image: 'new', series: 'catalog series', type: '' }];
		expect(compareCosmetic(input, cosmetic, catalogCosmetic)).toEqual({
			ok: true,
			value: {
				name: '',
				thumbnail: '',
				correct: false,
				usedBy: attempt >= 9 ? 'catalog class' : undefined
			}
		});
		expect(compareCosmetic(input, cosmetic, [])).toMatchObject({
			value: { usedBy: attempt >= 9 ? 'stored class' : undefined }
		});
		expect(compareUnusual(input, unusual, catalogUnusual)).toMatchObject({
			value: { series: attempt >= 9 ? 'catalog series' : undefined }
		});
		expect(compareUnusual(input, unusual, [])).toMatchObject({
			value: { series: attempt >= 9 ? 'stored series' : undefined }
		});
	}
);

it('Weapon retains exact names, class aliases, order-sensitive equality, overlap, ammo, and numeric years', () => {
	const answer = weapon('Answer', {
		usedBy: ['All classes (except Engineer and Spy)'],
		slot: ['Primary', 'Secondary'],
		qualities: ['Unique', 'Vintage'],
		releaseDate: 'December 17, 2009 Patch'
	});
	const guessed = weapon('Guess', {
		usedBy: ['Scout', 'Soldier', 'Pyro', 'Demoman', 'Heavy', 'Medic', 'Sniper'],
		slot: ['Secondary', 'Primary'],
		qualities: ['Vintage', 'Unique'],
		ammoLoaded: '6'
	});
	const daily = { name: 'Answer', hasWon: 3 };
	expect(compareWeapon({ guess: 'guess', numberOfGuesses: 1 }, daily, [answer, guessed])).toEqual({
		ok: false,
		reason: 'invalid-guess'
	});
	expect(compareWeapon({ guess: 'Guess', numberOfGuesses: 1 }, daily, [answer, guessed])).toEqual({
		ok: true,
		value: {
			correct: false,
			name: 'Guess',
			numberOfCorrectGuesses: 3,
			releaseDate: { status: 'later', value: 2007 },
			usedBy: { status: 'correct', value: guessed.usedBy },
			slot: { status: 'partial', value: guessed.slot },
			qualities: { status: 'partial', value: guessed.qualities },
			magazineSize: { status: 'incorrect', value: '6' }
		}
	});
	expect(compareWeapon({ guess: 'Answer', numberOfGuesses: 2 }, daily, [answer])).toMatchObject({
		value: {
			correct: true,
			numberOfCorrectGuesses: 4,
			magazineSize: { value: 'No ammo', status: 'correct' }
		}
	});
	expect(weaponReleaseYear('no year')).toBe(2007);
});

it('Weapon 2 filters only the answer pool and keeps legacy clue slices without mutating attributes', () => {
	const ineligible = weapon('Single', { attributes: [{ text: 'single', variant: 'neutral' }] });
	const answer = weapon('Answer');
	const before = structuredClone(answer);
	expect(selectWeaponTwo([ineligible, answer], firstItem)).toEqual({ name: 'Answer' });
	const daily = { name: 'Answer', hasWon: 0 };
	expect(
		compareWeaponTwo({ guess: 'Single', numberOfGuesses: 1 }, daily, [ineligible, answer])
	).toEqual({
		ok: true,
		value: {
			name: 'Single',
			correct: false,
			attributes: [
				{ text: '___ first', variant: 'positive' },
				{ text: '___ second', variant: 'negative' }
			]
		}
	});
	expect(compareWeaponTwo({ guess: 'Other', numberOfGuesses: 9 }, daily, [answer])).toMatchObject({
		value: {
			attributes: [
				{ text: '___ first', variant: 'positive' },
				{ text: '___ second', variant: 'negative' },
				{ text: '___ third', variant: 'neutral' }
			]
		}
	});
	expect(compareWeaponTwo({ guess: 'Answer', numberOfGuesses: 1 }, daily, [answer])).toMatchObject({
		value: { correct: true, attributes: expect.any(Array) }
	});
	expect(answer).toEqual(before);
});

it('Map retains case-insensitive nested feedback, ordered mode overlap, year direction, and crop bounds', () => {
	const answer = {
		name: '2Fort',
		image: 'image',
		thumbnail: 'thumb',
		gameModes: ['CTF', 'Arena'],
		releaseDate: '2007-10-10'
	};
	const other = {
		...answer,
		name: 'Other',
		gameModes: ['Arena', 'CTF'],
		releaseDate: '2010-01-01'
	};
	const daily = { name: '2Fort', startingPosX: 0, startingPosY: 1080, hasWon: 0 };
	expect(
		compareMap({ guess: '2fort', numberOfGuesses: 1 }, daily, [answer, other], 2026)
	).toMatchObject({ value: { correct: true, name: { value: '2Fort', status: 'correct' } } });
	expect(
		compareMap({ guess: 'OTHER', numberOfGuesses: 2 }, daily, [answer, other], 2026)
	).toMatchObject({
		value: { gameModes: { status: 'partial' }, releaseDate: { status: 'earlier', value: 2010 } }
	});
	expect(compareMap({ guess: 'unknown', numberOfGuesses: 3 }, daily, [answer], 2026)).toMatchObject(
		{
			value: {
				name: { value: '', status: 'incorrect' },
				releaseDate: { value: 2026 },
				thumbnail: ''
			}
		}
	);
	const values = [0, 0.999999999];
	expect(selectMap([answer], firstItem, () => values.shift()!)).toEqual({
		name: '2Fort',
		startingPosX: 0,
		startingPosY: 1080
	});
	expect(selectMap([answer], firstItem, () => 0.999999999)).toMatchObject({
		startingPosX: 1920,
		startingPosY: 1080
	});
});

it('Warpaint shortlist preserves seed order, membership and attempt-four/five elimination thresholds', () => {
	const catalog = [
		paint('Answer'),
		paint('A'),
		paint('B'),
		paint('C'),
		paint('D', 'Beta'),
		paint('E', 'Gamma'),
		paint('F', 'Delta', 'Elite')
	];
	const answer = catalog[0];
	expect(warpaintClues(answer, '2026-10-18', 3, catalog)).toEqual({});
	const fourth = warpaintClues(answer, '2026-10-18', 4, catalog);
	const fifth = warpaintClues(answer, '2026-10-18', 5, catalog);
	expect(fourth.shortlist?.map(({ name }) => name)).toEqual(['Answer', 'E', 'D', 'A', 'C', 'B']);
	expect(fourth.collection).toBeUndefined();
	expect(fourth.shortlist?.every(({ ruledOut }) => !ruledOut)).toBe(true);
	expect(fifth.collection).toBe('Alpha');
	expect(fifth.shortlist?.filter(({ ruledOut }) => ruledOut).map(({ name }) => name)).toEqual([
		'E',
		'D'
	]);
	expect(warpaintClues(answer, '2026-10-19', 4, catalog).shortlist).not.toEqual(fourth.shortlist);
	expect(
		compareWarpaint(
			{ guess: 'D', numberOfGuesses: 5 },
			{ name: 'Answer', hasWon: 0 },
			'2026-10-18',
			catalog
		)
	).toMatchObject({
		value: {
			correct: false,
			name: 'D',
			thumbnail: 'D.png',
			collection: 'Alpha',
			feedback: {
				collection: { value: 'Beta', status: 'incorrect' },
				grade: { value: 'Mercenary', status: 'correct' }
			}
		}
	});
});
