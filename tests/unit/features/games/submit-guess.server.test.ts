// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { GAME_MODE_IDS, type Evaluation } from '#lib/features/games/contracts.ts';
import { SubmitGuessService } from '#lib/features/games/submit-guess/service.server.ts';
import { SubmitWarpaintGuessService } from '#lib/features/games/submit-guess/warpaint-service.server.ts';
import { compareCosmetic } from '#lib/features/games/submit-guess/cosmetic.server.ts';
import { resolveDaily } from '#lib/features/games/common/daily.server.ts';
import { now, noop } from './fixtures';

it.each(GAME_MODE_IDS)(
	'%s rejects a stale day before reads, initialization, wins, or metrics',
	async (mode) => {
		const repo = { findDaily: vi.fn(), saveDaily: vi.fn(), incrementWins: vi.fn() };
		const choose = vi.fn(() => ({ name: 'Answer' }));
		const compare = vi.fn((): Evaluation<{ correct: boolean }> => ({
			ok: true,
			value: { correct: true }
		}));
		const recordGuess = vi.fn();
		const service = new SubmitGuessService({
			repo,
			choose,
			compare,
			now,
			formatTimestamp: (date) => date.toISOString(),
			metrics: { recordGuess },
			mode,
			onSelected: noop
		});
		expect(
			await service.execute({ guess: 'Answer', numberOfGuesses: 1, expectedDay: '2026-10-17' })
		).toEqual({ ok: false, reason: 'stale-day' });
		for (const operation of [
			repo.findDaily,
			repo.saveDaily,
			repo.incrementWins,
			choose,
			compare,
			recordGuess
		])
			expect(operation).not.toHaveBeenCalled();
	}
);

it('captures one clock value for selection, feedback, wins, and accepted metrics', async () => {
	const clock = vi
		.fn()
		.mockReturnValueOnce(now())
		.mockReturnValue(new Date('2026-10-19T00:00:00Z'));
	const selection = { name: 'Captain', thumbnail: 'old', rotation: 90, usedBy: 'Soldier' };
	let daily = { ...selection, hasWon: 5 };
	const repo = {
		findDaily: vi.fn(async () => daily),
		saveDaily: vi.fn(async () => daily),
		incrementWins: vi.fn(async () => {
			daily = { ...daily, hasWon: daily.hasWon + 1 };
		})
	};
	const catalog = [{ name: 'Captain', image: 'new', usedBy: 'All classes' }];
	const choose = vi.fn(() => selection);
	const recordGuess = vi.fn(async () => {});
	const service = new SubmitGuessService({
		repo,
		choose,
		compare: (input, answer) => compareCosmetic(input, answer, catalog),
		now: clock,
		formatTimestamp: (date) => date.toISOString(),
		metrics: { recordGuess },
		mode: 'cosmetic',
		onSelected: noop
	});
	const result = await service.execute({
		guess: 'Captain',
		numberOfGuesses: 9,
		expectedDay: '2026-10-18'
	});
	expect(result).toEqual({
		ok: true,
		value: {
			correct: true,
			name: 'Captain',
			thumbnail: 'new',
			usedBy: 'All classes',
			guessedAt: '2026-10-18T23:59:59.999Z'
		}
	});
	expect(clock).toHaveBeenCalledOnce();
	expect(repo.findDaily).toHaveBeenCalledWith('2026-10-18');
	expect(repo.incrementWins).toHaveBeenCalledWith('2026-10-18');
	expect(recordGuess).toHaveBeenCalledWith({
		mode: 'cosmetic',
		day: '2026-10-18',
		attempt: 9,
		correct: true
	});
	expect(choose).not.toHaveBeenCalled();
	expect(daily.hasWon).toBe(6);
});

it('records an accepted wrong guess without incrementing wins; rejected evaluations record nothing', async () => {
	const repo = {
		findDaily: async () => ({ name: 'Answer' }),
		saveDaily: vi.fn(),
		incrementWins: vi.fn()
	};
	const recordGuess = vi.fn(async () => {});
	const service = new SubmitGuessService({
		repo,
		choose: () => ({ name: 'Answer' }),
		compare: (input): Evaluation<{ correct: boolean }> =>
			input.guess === 'invalid'
				? { ok: false, reason: 'invalid-guess' }
				: { ok: true, value: { correct: false } },
		now,
		formatTimestamp: (date) => date.toISOString(),
		metrics: { recordGuess },
		mode: 'weapon',
		onSelected: noop
	});
	await service.execute({ guess: 'Other', numberOfGuesses: 2 });
	expect(recordGuess).toHaveBeenCalledWith({
		mode: 'weapon',
		day: '2026-10-18',
		attempt: 2,
		correct: false
	});
	expect(await service.execute({ guess: 'invalid', numberOfGuesses: 3 })).toEqual({
		ok: false,
		reason: 'invalid-guess'
	});
	expect(recordGuess).toHaveBeenCalledOnce();
	expect(repo.incrementWins).not.toHaveBeenCalled();
});

it('uses the persisted daily result when a concurrent Warpaint selection wins', async () => {
	const attempted = { name: 'Our selection' };
	const persisted = { name: 'Other request', hasWon: 7 };
	const onSelected = vi.fn();
	const saveDaily = vi.fn(async () => persisted);
	expect(
		await resolveDaily(
			{ findDaily: async () => null, saveDaily },
			'2026-10-18',
			() => attempted,
			onSelected
		)
	).toBe(persisted);
	expect(saveDaily).toHaveBeenCalledWith('2026-10-18', attempted);
	expect(onSelected).toHaveBeenCalledWith(attempted);
});

it('does not delegate unknown Warpaint names, and delegates known guesses unchanged', async () => {
	const execute = vi.fn(async () => ({ ok: true as const, value: { correct: false } }));
	const service = new SubmitWarpaintGuessService({
		isKnownGuess: (name) => name === 'Known',
		submit: { execute }
	});
	expect(await service.execute({ guess: 'Unknown', numberOfGuesses: 1 })).toEqual({
		ok: false,
		reason: 'invalid-guess'
	});
	expect(execute).not.toHaveBeenCalled();
	const input = { guess: 'Known', numberOfGuesses: 1, expectedDay: '2026-10-17' };
	await service.execute(input);
	expect(execute).toHaveBeenCalledWith(input);
});

it('does not report acceptance or record metrics when the win write fails', async () => {
	const recordGuess = vi.fn();
	const service = new SubmitGuessService({
		repo: {
			findDaily: async () => ({ name: 'Answer' }),
			saveDaily: vi.fn(),
			incrementWins: async () => {
				throw new Error('offline');
			}
		},
		choose: () => ({ name: 'Answer' }),
		compare: () => ({ ok: true as const, value: { correct: true } }),
		now,
		formatTimestamp: (date) => date.toISOString(),
		metrics: { recordGuess },
		mode: 'weapon',
		onSelected: noop
	});
	await expect(service.execute({ guess: 'Answer', numberOfGuesses: 1 })).rejects.toThrow('offline');
	expect(recordGuess).not.toHaveBeenCalled();
});
