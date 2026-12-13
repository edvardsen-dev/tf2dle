<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { weaponConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import type { WeaponFeedback } from '#lib/features/games/weapon/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import GuessesList from '#lib/features/games/ui/weapon/GuessesList.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<number>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<WeaponFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session)}
		<GameControls {session} {config} />
		<GuessesList guesses={session.progress!.guesses} />
	{/snippet}
</GameSession>
