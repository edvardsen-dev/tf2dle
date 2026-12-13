<script lang="ts">
	import WeaponGame from '#lib/features/games/ui/weapon/WeaponGame.svelte';
	import { getWeaponGame } from '#lib/features/games/load-game/weapon.remote.ts';
	import { submitWeaponGuess } from '#lib/features/games/submit-guess/weapon.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getWeaponGame();
	const yesterday = getYesterdayAnswer('weapon');
</script>

<WeaponGame {game} {yesterday} submitGuess={submitWeaponGuess} />
