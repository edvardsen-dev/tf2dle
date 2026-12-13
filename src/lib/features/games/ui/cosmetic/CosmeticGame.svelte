<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { cosmeticConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import type { CosmeticFeedback, CurrentCosmetic } from '#lib/features/games/cosmetic/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import IconShowcase from '#lib/components/games/IconShowcase.svelte';
	import GuessesList from '#lib/features/games/ui/cosmetic/GuessesList.svelte';
	import Hints from '#lib/features/games/ui/cosmetic/Hints.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<CurrentCosmetic>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<CosmeticFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session, current)}
		<IconShowcase gamemode="cosmetics" icon={current.cosmetic} guesses={session.progress!.guesses.length} hasWon={session.won} />
		<Hints guesses={session.progress!.guesses.length} usedBy={session.progress!.extra.usedBy} hasWon={session.won} />
		<GameControls {session} {config} />
		<GuessesList guesses={session.progress!.guesses} />
	{/snippet}
</GameSession>
