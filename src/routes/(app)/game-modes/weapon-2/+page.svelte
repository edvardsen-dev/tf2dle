<script lang="ts">
	import WeaponTwoGame from '#lib/features/games/ui/weapon-two/WeaponTwoGame.svelte';
	import { getWeaponTwoGame } from '#lib/features/games/load-game/weapon-two.remote.ts';
	import { submitWeaponTwoGuess } from '#lib/features/games/submit-guess/weapon-two.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getWeaponTwoGame();
	const yesterday = getYesterdayAnswer('weapon-2');
</script>

<WeaponTwoGame {game} {yesterday} submitGuess={submitWeaponTwoGuess} />
