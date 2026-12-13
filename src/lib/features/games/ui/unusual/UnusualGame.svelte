<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { unusualConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import type { UnusualFeedback, CurrentUnusual } from '#lib/features/games/unusual/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import IconShowcase from '#lib/components/games/IconShowcase.svelte';
	import GuessesList from '#lib/features/games/ui/unusual/GuessesList.svelte';
	import Hints from '#lib/features/games/ui/unusual/Hints.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<CurrentUnusual>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<UnusualFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session, current)}
		<IconShowcase gamemode="unusuals" icon={current.unusual} guesses={session.progress!.guesses.length} hasWon={session.won} size={{ width: 200, height: 200 }} framed={false} />
		<Hints guesses={session.progress!.guesses.length} series={session.progress!.extra.series} hasWon={session.won} />
		<GameControls {session} {config} />
		<GuessesList guesses={session.progress!.guesses} />
	{/snippet}
</GameSession>
