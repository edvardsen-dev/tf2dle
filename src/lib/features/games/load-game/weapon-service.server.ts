import { utcDay, type DayKey } from '#lib/common/time.ts';
import type { LoadedGame } from '#lib/features/games/contracts.ts';
import type { Weapon, WeaponDaily } from '#lib/features/games/weapon/model.server.ts';

interface Dependencies {
	repo: { findDaily(day: DayKey): Promise<WeaponDaily | null> };
	catalog: readonly Weapon[];
	now: () => Date;
}

export class LoadWeaponGameService {
	constructor(private readonly deps: Dependencies) {}
	async execute(): Promise<LoadedGame<number>> {
		const day = utcDay(this.deps.now());
		const daily = await this.deps.repo.findDaily(day);
		return {
			current: daily?.hasWon ?? 0,
			// Weapon images on the CDN are named after the weapon; `image` is its Wiki path.
			options: this.deps.catalog.map(({ name }) => ({ name, thumbnail: name })),
			day
		};
	}
}
