import { Axe, Sword, Map, GraduationCap, Sparkles, Paintbrush } from '@lucide/svelte';

export const modeMetadata = {
	weapon: { name: 'Weapon', prefix: 'weapon', challenge: 'weapon', description: "Guess today's weapon", icon: Axe, imagePath: 'weapons/thumbnails', next: 'weapon-2', delay: 3500 },
	'weapon-2': { name: 'Weapon 2', prefix: 'weapon_2', challenge: 'weapon', description: "Guess today's weapon based on its attributes", icon: Sword, imagePath: 'weapons/thumbnails', next: 'map', delay: 500 },
	map: { name: 'Map', prefix: 'map', challenge: 'map', description: "Guess today's map", icon: Map, imagePath: 'maps/thumbnails', next: 'cosmetic', delay: 2000 },
	cosmetic: { name: 'Cosmetic', prefix: 'cosmetic', challenge: 'cosmetic', description: "Guess today's cosmetic", icon: GraduationCap, imagePath: 'cosmetics', next: 'unusual', delay: 500 },
	unusual: { name: 'Unusual', prefix: 'unusual', challenge: 'unusual', description: "Guess today's unusual effect", icon: Sparkles, imagePath: 'unusuals', next: 'warpaint', delay: 1000 },
	warpaint: { name: 'Warpaint', prefix: 'warpaint', challenge: 'warpaint', description: "Identify today's warpaint from expanding image clues", icon: Paintbrush, imagePath: 'warpaints', next: null, delay: 2000 }
} as const;
