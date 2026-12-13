<script lang="ts">
	import UnusualGame from '#lib/features/games/ui/unusual/UnusualGame.svelte';
	import { getUnusualGame } from '#lib/features/games/load-game/unusual.remote.ts';
	import { submitUnusualGuess } from '#lib/features/games/submit-guess/unusual.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getUnusualGame();
	const yesterday = getYesterdayAnswer('unusual');
</script>

<UnusualGame {game} {yesterday} submitGuess={submitUnusualGuess} />
