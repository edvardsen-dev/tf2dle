import type { GameModeId } from '#lib/features/games/contracts.ts';
import type { GetYesterdayAnswer } from '#lib/features/games/get-yesterday/service.server.ts';
import { getYesterdayWeaponService } from '#lib/features/games/get-yesterday/weapon.dependencies.server.ts';
import { getYesterdayWeaponTwoService } from '#lib/features/games/get-yesterday/weapon-two.dependencies.server.ts';
import { getYesterdayMapService } from '#lib/features/games/get-yesterday/map.dependencies.server.ts';
import { getYesterdayCosmeticService } from '#lib/features/games/get-yesterday/cosmetic.dependencies.server.ts';
import { getYesterdayUnusualService } from '#lib/features/games/get-yesterday/unusual.dependencies.server.ts';
import { getYesterdayWarpaintService } from '#lib/features/games/get-yesterday/warpaint.dependencies.server.ts';

export const yesterdayServices = {
	weapon: getYesterdayWeaponService,
	'weapon-2': getYesterdayWeaponTwoService,
	map: getYesterdayMapService,
	cosmetic: getYesterdayCosmeticService,
	unusual: getYesterdayUnusualService,
	warpaint: getYesterdayWarpaintService
} satisfies Record<GameModeId, GetYesterdayAnswer>;
