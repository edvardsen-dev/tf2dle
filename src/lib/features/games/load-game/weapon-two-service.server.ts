import { utcDay } from '#lib/common/time.ts';
import { resolveDaily, type DailyStore } from '#lib/features/games/common/daily.server.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { CurrentWeaponTwo } from '#lib/features/games/weapon-two/contracts.ts';
import type {
	Weapon,
	WeaponTwoDaily,
	WeaponTwoSelection
} from '#lib/features/games/weapon-two/model.server.ts';
import { maskedAttributes } from '#lib/features/games/weapon-two/select-answer.server.ts';

interface Dependencies {
	repo: DailyStore<WeaponTwoDaily, WeaponTwoSelection>;
	catalog: readonly Weapon[];
	choose: () => WeaponTwoSelection;
	now: () => Date;
	onSelected: (selection: WeaponTwoSelection) => void;
}

export class LoadWeaponTwoGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<CurrentWeaponTwo>> {
		const day = utcDay(this.deps.now());
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const answer = this.deps.catalog.find(
			(item) => item.name === daily.name && item.attributes.length > 1
		);
		if (!answer) throw new Error('Selected weapon is missing from the answer pool');
		const attributes = maskedAttributes(answer);
		return {
			current: {
				weapon: { numberOfTotalAttributes: attributes.length - 1, attributes: [attributes[1]] },
				numberOfCorrectGuesses: daily.hasWon
			},
			// Weapon images on the CDN are named after the weapon; `image` is its Wiki path.
			options: this.deps.catalog.map(({ name }) => ({ name, thumbnail: name })),
			day
		};
	}
}
