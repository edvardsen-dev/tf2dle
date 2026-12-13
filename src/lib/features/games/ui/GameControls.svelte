<script lang="ts" generics="C, R extends GuessResult, G, E extends object">
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import type { ClientConfig } from '#lib/features/games/common/client-config.ts';
	import type { GameController } from '#lib/features/games/submit-guess/client-controller.svelte.ts';
	import { modeMetadata } from '#lib/features/games/mode-metadata.ts';
	import { CDN_URL } from '#lib/constants.ts';
	import Input from '#lib/components/games/Input.svelte';
	import CompletedResult from '#lib/components/games/CompletedResult.svelte';
	import CommunityStatus from '#lib/components/games/CommunityStatus.svelte';
	let { session, config, hidePicker = false }: {
		session: GameController<C, R, G, E>; config: ClientConfig<C, R, G, E>; hidePicker?: boolean;
	} = $props();
	const metadata = $derived(modeMetadata[config.mode]);
</script>

{#if session.progress && session.game}
	{#if !session.won}
		<CommunityStatus challenge={metadata.challenge} correctGuesses={session.count} />
		{#if !hidePicker}
			<Input data={session.game.options.map(option => ({ value: option.name, img: `${CDN_URL}/${metadata.imagePath}/${option.thumbnail}.png` }))}
				guessed={session.progress.guesses.map(config.name)} onselect={session.submit}
				validating={session.pending || session.loading || session.progress.lastEvent?.event === 'won'}
				imageSize={config.mode === 'warpaint' ? 4 : 3} />
		{/if}
	{:else}
		<CompletedResult mode={config.mode} challenge={metadata.challenge} guesses={session.progress.guesses}
			streak={session.progress.streak} correctGuesses={session.count} />
	{/if}
{/if}
