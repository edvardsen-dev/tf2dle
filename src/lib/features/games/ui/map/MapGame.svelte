<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { mapConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import type { MapFeedback, CurrentMap } from '#lib/features/games/map/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import { CDN_URL } from '#lib/constants.ts';
	import GuessesList from '#lib/features/games/ui/map/GuessesList.svelte';
	import ImageShowcase from '#lib/features/games/ui/map/ImageShowcase.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<CurrentMap>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<MapFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session, current)}
		<ImageShowcase url="{CDN_URL}/maps/originals/{current.image.url}.png" startingPos={current.image.startingPos}
			numberOfGuesses={session.progress!.guesses.length} hasWon={session.won} mapName={session.progress!.extra.mapName} />
		<GameControls {session} {config} />
		<GuessesList guesses={session.progress!.guesses} />
	{/snippet}
</GameSession>
