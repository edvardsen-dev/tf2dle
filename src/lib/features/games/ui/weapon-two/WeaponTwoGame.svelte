<script lang="ts">
	import GameSession from '#lib/features/games/ui/GameSession.svelte';
	import GameControls from '#lib/features/games/ui/GameControls.svelte';
	import { weaponTwoConfig as config } from '#lib/features/games/record-guess/client-bindings.ts';
	import type { GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import type { WeaponTwoFeedback, CurrentWeaponTwo } from '#lib/features/games/weapon-two/contracts.ts';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import { CDN_URL } from '#lib/constants.ts';
	import GuessesList from '#lib/features/games/ui/weapon-two/GuessesList.svelte';
	let { game, yesterday, submitGuess }: { game: GameQuery<CurrentWeaponTwo>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<WeaponTwoFeedback & GuessResult> } = $props();
</script>

<GameSession {game} {yesterday} {submitGuess} {config}>
	{#snippet children(session, current)}
		{@const extra = session.progress!.extra}
		<div class="grid gap-4 text-sm justify-items-center mb-8">
			{#if extra.correctWeapon}
				<img src="{CDN_URL}/weapons/thumbnails/{extra.correctWeapon}.png" alt={extra.correctWeapon} class="size-20 object-contain border rounded-md" />
				<h2 class="rounded-md text-lg py-2 px-4">{extra.correctWeapon}</h2>
			{:else}
				<div class="size-20 border rounded-md"></div>
				<h2 class="rounded-md text-lg py-2 px-4 w-[150px] text-muted-foreground text-center">???</h2>
			{/if}
			<div class="grid gap-1 text-center">
				{#each extra.clues as clue}
					<p class={clue.variant === 'positive' ? 'text-positive' : clue.variant === 'negative' ? 'text-negative' : 'text-neutral'}>{clue.text}</p>
				{/each}
				{#each Array(Math.max(0, current.weapon.numberOfTotalAttributes - extra.clues.length)) as _, index}
					<p class="bg-muted rounded-md text-muted-foreground text-sm py-1 px-2">Clue {extra.clues.length + index + 1}</p>
				{/each}
			</div>
		</div>
		<GameControls {session} {config} />
		<GuessesList guesses={session.progress!.guesses} />
	{/snippet}
</GameSession>
