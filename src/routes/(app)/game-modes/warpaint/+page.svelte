<script lang="ts">
	import WarpaintGame from '#lib/features/games/ui/warpaint/WarpaintGame.svelte';
	import { getWarpaintGame } from '#lib/features/games/load-game/warpaint.remote.ts';
	import { submitWarpaintGuess } from '#lib/features/games/submit-guess/warpaint.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getWarpaintGame();
	const yesterday = getYesterdayAnswer('warpaint');
</script>

<WarpaintGame {game} {yesterday} submitGuess={submitWarpaintGuess} />
