<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { warpaintConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import { WARPAINT_HINTS, type WarpaintFeedback, type CurrentWarpaint } from '#lib/features/games/warpaint/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import ImageShowcase from '#lib/features/gamemodes/warpaint/ImageShowcase.svelte';
	import GuessesList from '#lib/features/gamemodes/warpaint/GuessesList.svelte';
	import Hints from '#lib/features/gamemodes/warpaint/Hints.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<CurrentWarpaint>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<WarpaintFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session, current)}
		{@const guesses = session.progress!.guesses}
		{@const latest = guesses[0]}
		{@const clues = { shortlist: guesses.length >= WARPAINT_HINTS.shortlist ? latest?.shortlist : undefined, collection: guesses.length >= WARPAINT_HINTS.collection ? latest?.collection : undefined }}
		<ImageShowcase {...current.warpaint} guesses={guesses.length} hasWon={session.won} />
		<Hints guesses={guesses.length} {clues} guessedNames={guesses.map(guess => guess.name)} hasWon={session.won}
			validating={session.pending || session.loading || session.progress!.lastEvent?.event === 'won'} pendingGuess={session.pendingGuess} onselect={session.submit} />
		<GameControls {session} {config} hidePicker={!!clues.shortlist} />
		<GuessesList {guesses} />
	{/snippet}
</GameSession>
