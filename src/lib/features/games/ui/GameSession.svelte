<script lang="ts" generics="C, R extends GuessResult, G, E extends object">
	import { onMount, untrack, type Snippet } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { GuessResult } from '#lib/features/games/contracts.ts';
	import type { ClientConfig, GameQuery, YesterdayQuery, SubmitGuess } from '#lib/features/games/common/client-config.ts';
	import { GameController } from '#lib/features/games/submit-guess/client-controller.svelte.ts';
	import { LocalProgressRepository } from '#lib/features/games/repositories/progress.local-storage.ts';
	import { modeMetadata } from '#lib/features/games/mode-metadata.ts';
	import GameShell from '#lib/components/games/GameShell.svelte';
	import VictoryDialog from '#lib/components/games/VictoryDialog.svelte';
	import YesterdayAnswer from '#lib/components/games/YesterdayAnswer.svelte';
	let { game, yesterday, submitGuess, config, children }: {
		game: GameQuery<C>; yesterday: YesterdayQuery; submitGuess: SubmitGuess<R>;
		config: ClientConfig<C, R, G, E>;
		children: Snippet<[GameController<C, R, G, E>, C]>;
	} = $props();
	const initialConfig = untrack(() => config);
	const metadata = modeMetadata[initialConfig.mode];
	const session = new GameController({
		config: initialConfig,
		repository: new LocalProgressRepository<G, E>({
			getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value), removeItem: key => localStorage.removeItem(key)
		}, metadata.prefix, initialConfig.extraKeys),
		load: async () => { await game.refresh(); return await game; },
		submit: input => submitGuess(input), now: () => new Date().toISOString().slice(0, 10),
		revealDelay: () => prefersReducedMotion.current ? 0 : metadata.delay
	});
	let answer = $state<string>();
	let yesterdayError = $state(false);
	let yesterdayLoading = $state(false);
	let showSkeleton = $state(false);
	let active = true;
	async function loadYesterday() {
		if (yesterdayLoading) return;
		yesterdayLoading = true;
		yesterdayError = false;
		try { await yesterday.refresh(); const result = await yesterday; if (active) answer = result; }
		catch { if (active) yesterdayError = true; }
		finally { if (active) yesterdayLoading = false; }
	}
	onMount(() => {
		const timer = setTimeout(() => { showSkeleton = true; }, 150);
		void session.refresh();
		void loadYesterday();
		const focus = () => { void session.checkDay(); };
		window.addEventListener('focus', focus);
		const statisticsCleared = (event: Event) => {
			if ((event as CustomEvent<string>).detail === metadata.prefix) session.clearStatistics();
		};
		window.addEventListener('game-statistics-cleared', statisticsCleared);
		return () => { active = false; session.destroy(); clearTimeout(timer); window.removeEventListener('focus', focus); window.removeEventListener('game-statistics-cleared', statisticsCleared); };
	});
</script>

<GameShell title={metadata.name} description={metadata.description} tries={session.progress?.guesses.length ?? 0}
	streak={session.progress?.streak ?? 0} stats={session.progress?.stats ?? []}
	loading={session.loading && showSkeleton && !session.game} error={session.loadError} retry={session.refresh}>
	{#if session.game && session.progress}
		<div class="grid gap-4" aria-busy={session.pending || session.loading}>
			{#if session.storageError}<p role="alert" class="text-sm text-destructive">{session.storageError}</p>{/if}
			{@render children(session, session.game.current)}
			{#if session.actionError}<p role="alert" class="text-sm text-destructive">{session.actionError}</p>{/if}
		</div>
	{:else if !showSkeleton}<div class="min-h-40" aria-label="Loading puzzle" aria-busy="true"></div>{/if}
	{#snippet footer()}
		{#if yesterdayError}
			<p role="alert">Could not load yesterday's answer. <button class="underline focus-visible:outline-2" onclick={loadYesterday}>Retry yesterday's answer</button></p>
		{:else if answer}<YesterdayAnswer challenge={metadata.challenge} {answer} />
		{:else}<p role="status">Loading yesterday's answer...</p>{/if}
	{/snippet}
	{#snippet victory()}
		{#if session.game && session.progress?.guesses[0]}
			{@const guess = session.progress.guesses[0]}
			<VictoryDialog bind:open={session.openVictoryDialog}
				img={{ src: config.image(guess, session.game.current), alt: config.name(guess) }}
				imgSize={config.mode === 'map' ? undefined : '10rem'} challenge={metadata.name} value={config.name(guess)}
				tries={session.progress.guesses.length} streak={session.progress.streak} correctGuesses={session.count}
				nextChallenge={metadata.next ? `/game-modes/${metadata.next}` : undefined}
				shareMode={config.mode} shareGuesses={session.progress.guesses} />
		{/if}
	{/snippet}
</GameShell>
