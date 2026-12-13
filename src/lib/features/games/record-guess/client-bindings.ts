import type { ClientConfig } from '#lib/features/games/common/client-config.ts';
import type { GuessResult } from '#lib/features/games/contracts.ts';
import type { WeaponFeedback } from '#lib/features/games/weapon/contracts.ts';
import type { WeaponTwoFeedback, CurrentWeaponTwo } from '#lib/features/games/weapon-two/contracts.ts';
import type { MapFeedback, CurrentMap } from '#lib/features/games/map/contracts.ts';
import type { CosmeticFeedback, CurrentCosmetic } from '#lib/features/games/cosmetic/contracts.ts';
import type { UnusualFeedback, CurrentUnusual } from '#lib/features/games/unusual/contracts.ts';
import type { WarpaintFeedback, CurrentWarpaint } from '#lib/features/games/warpaint/contracts.ts';
import { RecordGuessService } from '#lib/features/games/record-guess/service.ts';
import { CDN_URL } from '#lib/constants.ts';

type Result<T> = T & GuessResult;
const identityRecord = <R extends GuessResult, E extends object>(updateExtra: (extra: E, result: R) => E) =>
	new RecordGuessService<R, R, E>({ toStoredGuess: result => result, updateExtra });
const image = (path: string, name: string) => `${CDN_URL}/${path}/${name}.png`;

export const weaponConfig: ClientConfig<number, Result<WeaponFeedback>, Result<WeaponFeedback>, Record<string, never>> = {
	mode: 'weapon', initialExtra: () => ({}), extraKeys: {},
	record: identityRecord(extra => extra), count: current => current,
	name: guess => guess.name, image: guess => image('weapons/thumbnails', guess.name)
};

type WeaponTwoExtra = { clues: WeaponTwoFeedback['attributes']; correctWeapon: string | null };
type WeaponTwoStored = { name: string; correct: boolean };
export const weaponTwoConfig: ClientConfig<CurrentWeaponTwo, Result<WeaponTwoFeedback>, WeaponTwoStored, WeaponTwoExtra> = {
	mode: 'weapon-2', initialExtra: current => ({ clues: current.weapon.attributes, correctWeapon: null }),
	extraKeys: { clues: 'weapon_2_clues', correctWeapon: 'weapon_2_correct_weapon' },
	record: new RecordGuessService({
		toStoredGuess: (result, name) => ({ name, correct: result.correct }),
		updateExtra: (extra, result) => ({ clues: result.attributes, correctWeapon: result.correct ? result.name : extra.correctWeapon })
	}),
	count: current => current.numberOfCorrectGuesses,
	name: guess => guess.name, image: guess => image('weapons/thumbnails', guess.name)
};

export const mapConfig: ClientConfig<CurrentMap, Result<MapFeedback>, Result<MapFeedback>, { mapName: string }> = {
	mode: 'map', initialExtra: () => ({ mapName: '' }), extraKeys: { mapName: 'map_todays_map_name' },
	record: identityRecord((extra, result) => ({ mapName: result.correct ? result.name.value : extra.mapName })),
	count: current => current.correctGuesses,
	name: guess => guess.name.value, image: (_guess, current) => image('maps/originals', current.image.url)
};

export const cosmeticConfig: ClientConfig<CurrentCosmetic, Result<CosmeticFeedback>, Result<CosmeticFeedback>, { usedBy: string | null }> = {
	mode: 'cosmetic', initialExtra: () => ({ usedBy: null }), extraKeys: { usedBy: 'cosmetic_used_by' },
	record: identityRecord((extra, result) => ({ usedBy: result.usedBy ?? extra.usedBy })),
	count: current => current.numbersOfCorrectGuesses,
	name: guess => guess.name, image: guess => image('cosmetics', guess.thumbnail)
};

export const unusualConfig: ClientConfig<CurrentUnusual, Result<UnusualFeedback>, Result<UnusualFeedback>, { series: string | null }> = {
	mode: 'unusual', initialExtra: () => ({ series: null }), extraKeys: { series: 'unusual_series' },
	record: identityRecord((extra, result) => ({ series: result.series ?? extra.series })),
	count: current => current.numberOfCorrectGuesses,
	name: guess => guess.name, image: guess => image('unusuals', guess.thumbnail)
};

export const warpaintConfig: ClientConfig<CurrentWarpaint, Result<WarpaintFeedback>, Result<WarpaintFeedback>, Record<string, never>> = {
	mode: 'warpaint', initialExtra: () => ({}), extraKeys: {}, record: identityRecord(extra => extra),
	count: current => current.numberOfCorrectGuesses,
	name: guess => guess.name, image: guess => image('warpaints', guess.thumbnail)
};
