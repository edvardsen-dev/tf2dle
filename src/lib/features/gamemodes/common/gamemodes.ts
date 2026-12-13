import { modeMetadata } from '#lib/features/games/mode-metadata.ts';
import type { GameModeId } from '#lib/features/games/contracts.ts';

const introductions: Partial<Record<GameModeId, string>> = {
	'weapon-2': '2024-12-01', unusual: '2024-08-01', warpaint: '2026-12-31'
};
const descriptions: Record<GameModeId, string> = {
	weapon: 'Guess the correct weapon based on hints',
	'weapon-2': 'Guess the correct weapon based on weapon attributes',
	map: 'Guess the correct map', cosmetic: 'Guess the correct cosmetic',
	unusual: 'Guess the correct unusual effect', warpaint: 'Identify the warpaint from expanding image clues'
};

export const gameModes = (Object.keys(modeMetadata) as GameModeId[]).map(mode => ({
	...modeMetadata[mode], mode, id: modeMetadata[mode].prefix, href: `/${mode}`,
	description: descriptions[mode], disabled: false,
	newUntil: introductions[mode]
}));
