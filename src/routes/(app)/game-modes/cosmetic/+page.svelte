<script lang="ts">
	import CosmeticGame from '#lib/features/games/ui/cosmetic/CosmeticGame.svelte';
	import { getCosmeticGame } from '#lib/features/games/load-game/cosmetic.remote.ts';
	import { submitCosmeticGuess } from '#lib/features/games/submit-guess/cosmetic.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getCosmeticGame();
	const yesterday = getYesterdayAnswer('cosmetic');
</script>

<CosmeticGame {game} {yesterday} submitGuess={submitCosmeticGuess} />
