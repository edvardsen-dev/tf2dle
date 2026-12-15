import { goto } from '$app/navigation';
import { openSettings } from '#lib/stores/settings.ts';
import { Gamepad2, Gift, Settings, MessageSquareText, Heart, Home, Scroll } from '@lucide/svelte';
import { modeMetadata } from '#lib/features/games/mode-metadata.ts';
import { isWrappedSeason, wrappedYear } from '#lib/features/wrapped/season.ts';
import type { LucideProps } from '@lucide/svelte';
import type { Component } from 'svelte';

export type CommandGroup = {
	title: string;
	commands: CommandType[];
};

export type CommandType = {
	icon: Component<LucideProps>;
	label: string;
	keywords: string[];
	action: (...args: any[]) => any;
	options?: CommandOption[];
};

export type CommandOption = {
	icon: Component<LucideProps>;
	label: string;
	value: string;
};

// Built when the menu opens, so seasonal entries like Wrapped come and go without a reload.
export const buildCommandGroups = (now: Date): CommandGroup[] => [
	{
		title: 'Navigation',
		commands: [
			{
				label: 'Home',
				icon: Home,
				keywords: ['Home', 'Navigation'],
				action: () => goto('/')
			},
			{
				label: 'Gamemodes',
				icon: Gamepad2,
				keywords: ['Gamemodes', 'Navigation'],
				// Built from the mode list, so new modes show up here automatically.
				options: Object.entries(modeMetadata).map(([mode, meta]) => ({
					label: meta.name,
					value: mode,
					icon: meta.icon
				})),
				action: (gamemode: string) => goto(`/game-modes/${gamemode}`)
			},
			// Only listed while Wrapped is open, like the header link.
			...(isWrappedSeason(now)
				? [
						{
							label: `Wrapped ${wrappedYear(now)}`,
							icon: Gift,
							keywords: ['Wrapped', 'Year', 'Stats', 'Navigation'],
							action: () => goto('/wrapped')
						}
					]
				: []),
			{
				label: 'Patch notes',
				icon: Scroll,
				keywords: ['Patch notes', 'Navigation'],
				action: () => goto('/patch-notes')
			}
		]
	},
	{
		title: 'Preferences',
		commands: [
			{
				label: 'Settings',
				icon: Settings,
				keywords: ['Settings', 'Preferences'],
				action: () => openSettings.set(true)
			}
		]
	},
	{
		title: 'Other',
		commands: [
			{
				label: 'Give feedback',
				icon: MessageSquareText,
				keywords: ['Give feedback', 'Other'],
				action: () => window.open('https://www.reddit.com/user/jaakim/', '_blank')
			},
			{
				label: 'Support this page',
				icon: Heart,
				keywords: ['Support this page', 'Other'],
				action: () => window.open('https://buymeacoffee.com/joakimedvam', '_blank')
			}
		]
	}
];

export const allCommands = buildCommandGroups(new Date())
	.flatMap((group) => group.commands)
	.flatMap((command) => {
		let commands = [command.label];
		command.options?.forEach((option) => {
			commands.push(option.label);
		});
		return commands;
	});

export function findCommand(label: string) {
	const commandGroups = buildCommandGroups(new Date());
	let found = null;
	let i = 0;
	while (!found && i < commandGroups.length) {
		let j = 0;
		while (!found && j < commandGroups[i].commands.length) {
			if (commandGroups[i].commands[j].label.toLowerCase() === label.toLowerCase()) {
				found = commandGroups[i].commands[j];
			}
			j++;
		}
		i++;
	}

	return found;
}
