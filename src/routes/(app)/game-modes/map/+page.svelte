<script lang="ts">
	import MapGame from '#lib/features/games/ui/map/MapGame.svelte';
	import { getMapGame } from '#lib/features/games/load-game/map.remote.ts';
	import { submitMapGuess } from '#lib/features/games/submit-guess/map.remote.ts';
	import { getYesterdayAnswer } from '#lib/features/games/get-yesterday/controller.remote.ts';
	const game = getMapGame();
	const yesterday = getYesterdayAnswer('map');
</script>

<MapGame {game} {yesterday} submitGuess={submitMapGuess} />
