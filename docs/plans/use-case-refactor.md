# Use-case-centered refactor plan

Status: revised proposal. This branch contains the plan, not the application refactor.

The Markdown file is the source of truth. The adjacent `use-case-refactor.html` contains the same plan, with navigation, readable code blocks, and print styles. Open it directly in a browser. Regenerate it with `uv run --script docs/plans/render-use-case-refactor.py` after editing this file.

## Contents

- [1. Architectural decision](#1-architectural-decision)
- [2. Compatibility and allowed improvements](#2-compatibility-and-allowed-improvements)
- [3. Target structure](#3-target-structure)
- [4. Small interfaces and common code](#4-small-interfaces-and-common-code)
- [5. Submit a guess: complete server example](#5-submit-a-guess-complete-server-example)
- [6. Load a game and get yesterday: independent services](#6-load-a-game-and-get-yesterday-independent-services)
- [7. Client use cases and presentation](#7-client-use-cases-and-presentation)
- [8. Loading, errors, and interaction improvements](#8-loading-errors-and-interaction-improvements)
- [9. Storage and new game modes](#9-storage-and-new-game-modes)
- [10. Other application features](#10-other-application-features)
- [11. Migration sequence](#11-migration-sequence)
- [12. Verification and test examples](#12-verification-and-test-examples)
- [13. Completion criteria](#13-completion-criteria)

## 1. Architectural decision

Use one endpoint per operation with a consistent input/output contract, backed by a focused service with an `execute` method. Uniform operations such as getting yesterday's answer accept a validated game-mode argument and resolve a configured service from a use-case-specific registry. Operations with materially different results or workflows keep mode-specific endpoints.

The service owns the business flow and declares the small dependency interfaces that it consumes. The controller handles SvelteKit details and validated lookup. The repository implements storage operations.

For example, submitting a Cosmetic guess has this path:

```text
submit-guess/cosmetic.remote.ts
  -> SubmitGuessService.execute(input)
       -> repo.findDaily / repo.saveDaily / repo.incrementWins
       -> Cosmetic selection and comparison functions
       -> metrics.recordGuess
```

Loading Cosmetic data is a different use case with a different service and dependency object. It cannot increment wins because its repository interface does not expose that operation.

### What changes from the first proposal

- Remove `createCosmeticApplication` and all equivalent per-mode application objects.
- Do not replace them with a renamed `CosmeticService` that exposes `load`, `guess`, and `yesterday` methods.
- Give each operation its own controller, service, and composition module.
- Use one `getYesterdayAnswer(mode)` query for all six modes, backed by a server-only registry of configured services. Keep the registry local to this use case.
- Put interfaces beside the consuming service. A repository can structurally satisfy several small interfaces, like Go's implicit interface implementation.
- Reuse a service implementation across compatible modes. Instantiate it with the dependencies for one concrete use case.
- Share ordinary helpers when several use cases genuinely need the same rule. Internal helpers do not need endpoints.
- Preserve the established visual design and game rules. Improve loading, error recovery, and interactions where there is a clear benefit.

### Choose the endpoint around the contract

Here, an endpoint means a remote query or command export. SvelteKit owns its generated HTTP URL.

| Concrete use case                   | Endpoint                             | Service type                                    | Needed storage operations                |
| ----------------------------------- | ------------------------------------ | ----------------------------------------------- | ---------------------------------------- |
| Submit Cosmetic guess               | `submitCosmeticGuess` command        | `SubmitGuessService`                            | Read/select daily answer, increment wins |
| Load Cosmetic game                  | `getCosmeticGame` query              | `LoadCosmeticGameService`                       | Read/select daily answer                 |
| Get yesterday's answer for any mode | `getYesterdayAnswer(mode)` query     | `GetYesterdayService`, selected from a registry | Read/select yesterday's answer           |
| Submit Unusual guess                | `submitUnusualGuess` command         | The same `SubmitGuessService` type              | Unusual repository methods               |
| List admin logs                     | `listAdminLogs` query                | `ListAdminLogsService`                          | Read a page of logs                      |
| Update notification                 | `updateNotification` command or form | `UpdateNotificationService`                     | Read notification, save update           |

The first and fourth rows reuse one implementation, with separate typed instances. Yesterday has one query because every mode returns a string. Its registry contains only yesterday services, never an object exposing all operations for a mode. Internal helpers do not need endpoints.

| Operation                  | Endpoint decision                                    | Reason                                                                     |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------- |
| Yesterday's answer         | One query with a mode argument                       | Same operation and string result across all modes                          |
| Community win count        | One query with a mode argument if exposed separately | Same numeric result; do not add a request if load data already supplies it |
| Picker options             | One query if all options use an agreed common DTO    | Straightforward once value/image fields have the same meaning              |
| Current game data          | Keep mode-specific queries initially                 | Different clue payloads and initialization requirements                    |
| Submit guess               | Keep mode-specific commands initially                | Precise feedback types and some workflow differences                       |
| A new mode's unique action | Its own endpoint and service                         | No need to force it into an unrelated common contract                      |

A mode-discriminated result union can support a common submit endpoint later. It also makes callers narrow the result and can require more type machinery. Adopt it only if it makes the actual callers simpler. Sharing the service implementation does not require sharing the endpoint.

### Registry and strategy, without a framework

A registry is a lookup table. Dependency injection supplies each service's repository and rule functions. Selecting interchangeable behavior at runtime is the strategy pattern; selecting a storage adapter alone is also reasonably described as repository selection. The useful design is the small contract, not the pattern name.

Register fully constructed, stateless services rather than rebuilding them in the controller. Yesterday's missing-row behavior also needs mode-specific selection and logging dependencies, so registering only a repository would leave construction or business logic in the controller. Keep those rules in services and pure server-side helpers, not in repositories.

Use a finite validated mode union and an explicit object literal. Do not accept arbitrary import paths, table names, or registry keys. Services never look themselves up from a global container. Request-specific identity or cookies remain per-request inputs, not mutable fields on registered instances.

### Keep the design small

Use plain TypeScript classes or functions and object-literal dependencies. The examples use classes with one public `execute` method because that makes the use-case boundary explicit. No DI container, service locator, base-class hierarchy, plugin framework, event bus, or generic Prisma delegate router is needed.

A few repeated lines of wiring are acceptable. A generic framework that needs more explanation than the use cases it replaces is not.

## 2. Compatibility and allowed improvements

### Keep these contracts

- Page URLs stay the same: `/`, `/patch-notes`, `/admin`, `/admin/login`, `/admin/logs`, `/admin/notification`, and `/game-modes/{weapon,weapon-2,map,cosmetic,unusual,warpaint}`.
- Keep the visual identity, page layout, mode content, images, comparison grids, hints, completed views, dialogs, settings, and navigation destinations.
- Preserve answer pools, comparisons, clue thresholds, daily selection, existing answers, community counters, metrics meaning, notification rules, and admin authorization.
- Preserve existing browser progress, streaks, statistics, settings, and storage keys. Do not require players to start over.
- Keep `prisma/schema.prisma`, its generator output path, and migration history unchanged. No schema migration or data cleanup is part of this refactor.
- Server URLs and DTOs can change. Retained legacy endpoints are temporary adapters, not permanent additional implementations.

### Improvements are part of the refactor

Loading, errors, and interactions may change when they improve the experience. They do not need to reproduce today's inconsistencies.

Examples include section-level loading, inline retry, retaining a failed guess in the input, blocking double submission, accessible feedback, consistent reduced-motion behavior, and saving an accepted win before its animation finishes. Section 8 makes these changes concrete.

Record each change with its old behavior, intended benefit, and acceptance test. This is a short implementation checklist, not a separate approval process. Do not use a UX change to alter hint thresholds, scoring, answer selection, or established streak rules.

### Findings from this repository

The project already uses `@sveltejs/kit` 3.0.1. `vite.config.ts` enables remote functions and async Svelte compilation. Use the installed `$app/server` `query` and `command` APIs. There is no framework upgrade in this plan. Use the declared pnpm 12.10.1 and Node 24 tooling.

Five server game services live in `src/lib/server/services/`; Warpaint lives under `src/lib/features/gamemodes/warpaint/server/`. They accept repositories but also import time, datasets, randomness, logging, and production singleton instances.

On the client, `useGameEngine.ts` handles Weapon, Unusual, and Warpaint. Map, Cosmetic, and Weapon 2 repeat similar lifecycle code in pages. `GameShell.svelte` assumes a string guess name, which does not fit Map's `name.value`. Existing browser tests intercept REST URLs, so their setup must change with the transport.

### Mode-specific rules to retain

| Mode     | Rules and data                                                                                                                                                | Presentation-specific behavior                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Weapon   | Exact-name lookup; 2007 release-year fallback; class aliases; order-sensitive equality and partial array overlap; ammo comparison                             | Comparison grid and Weapon-only share emoji grid                          |
| Weapon 2 | Answer pool requires more than one attribute; picker still lists all weapons; mask answer name; initial clue is index 1; keep `slice(1, tries + 2)` semantics | Separate stored clues and revealed answer                                 |
| Map      | Case-insensitive lookup; game-mode/year comparisons; stored image origin with x 0..1920 and y 0..1080                                                         | Nested name feedback, expanding image, stored answer label                |
| Cosmetic | Quarter-turn rotation; catalog image/class with stored fallback; class clue at attempt 9                                                                      | Obscured icon and stored `usedBy` clue                                    |
| Unusual  | Quarter-turn rotation; catalog image/series with stored fallback; series clue at attempt 9                                                                    | Obscured effect and stored series clue                                    |
| Warpaint | Unique-date upsert; crop fallback; collection/grade feedback; deterministic shortlist at attempt 4; collection and elimination at attempt 5                   | Larger crop at 1, canvas at 2, full image at 3; shortlist replaces picker |

Current victory delays are 3,500 ms for Weapon, 500 ms for Weapon 2 and Cosmetic, 2,000 ms for Map and Warpaint, and 1,000 ms for Unusual. Warpaint already removes the delay with reduced motion. These are baselines for presentation improvements, not mandatory delays to preserve forever.

Unusual currently sends some loading failures to the route error page, while other modes show inline recovery. That difference should be removed where inline recovery is more useful.

Weapon's initial GET reads only the win count and returns zero when no daily row exists. Preserve that storage behavior in its load service unless there is a concrete reason to initialize earlier. Map uses `Math.random` for coordinates and `crypto.randomInt` for answer selection; inject those sources and preserve the selection bounds.

### Browser storage compatibility

All modes use `<prefix>_guesses`, `<prefix>_last_event`, `<prefix>_streak`, and `<prefix>_stats`.

| Page mode  | Prefix     | Additional keys                             |
| ---------- | ---------- | ------------------------------------------- |
| `weapon`   | `weapon`   | None                                        |
| `weapon-2` | `weapon_2` | `weapon_2_clues`, `weapon_2_correct_weapon` |
| `map`      | `map`      | `map_todays_map_name`                       |
| `cosmetic` | `cosmetic` | `cosmetic_used_by`                          |
| `unusual`  | `unusual`  | `unusual_series`                            |
| `warpaint` | `warpaint` | Clues embedded in guess responses           |

Weapon 2 stores `{ name, correct }` guesses without `guessedAt`; its last-event record supplies the date. Keep the existing key names and accept existing serialized shapes. Do not impose a common wire DTO on persisted data. Keep sparse statistics histograms compatible, including serialized null buckets.

## 3. Target structure

Group by use case first. Put pure mode-specific calculations within the use case they serve. Share a mode model or selection function only when several use cases need it.

Proposed paths:

```text
src/lib/features/games/
  contracts.ts
  mode-metadata.ts
  submit-guess/
    service.server.ts                  # One common server service implementation
    input-schema.server.ts
    cosmetic.server.ts                 # Cosmetic comparison rule
    cosmetic.remote.ts                 # One command export
    cosmetic.dependencies.server.ts    # Constructs only that use case
    weapon.server.ts
    weapon.remote.ts
    weapon.dependencies.server.ts
    ...                                # Other mode bindings
    client-controller.svelte.ts        # Pending state and UI feedback
  load-game/
    cosmetic-service.server.ts         # Load-specific business logic
    cosmetic.remote.ts
    cosmetic.dependencies.server.ts
    weapon-service.server.ts
    ...
  get-yesterday/
    service.server.ts                  # Common name/date workflow
    controller.remote.ts               # One getYesterdayAnswer(mode) query
    input-schema.server.ts
    registry.server.ts                 # Only yesterday services
    cosmetic.dependencies.server.ts
    ...                                # Other configured yesterday services
  restore-progress/
    service.ts
  record-guess/
    service.ts                         # Browser progress after acceptance
    cosmetic.ts                        # Mode-specific extra-state update
    ...
  clear-statistics/
    service.ts
  common/
    daily.server.ts                    # Server-only lookup helper, no endpoint
    progress.ts                        # Browser-safe progress model
  cosmetic/
    contracts.ts                       # Browser-safe feedback types
    model.server.ts                    # Internal catalog/daily record types
    select-answer.server.ts            # Reused by load/guess/yesterday
    selection-log.server.ts
  weapon/
    contracts.ts
    model.server.ts
    select-answer.server.ts
  ...
  repositories/
    cosmetic.prisma.server.ts          # One adapter, several narrow consumers
    weapon.prisma.server.ts
    ...
    progress.local-storage.ts
  ui/
    GameShell.svelte
    Input.svelte
    ...
    cosmetic/CosmeticGame.svelte
    cosmetic/Hints.svelte
    cosmetic/GuessesList.svelte
    ...

src/lib/features/
  metrics/record-guess/service.server.ts
  metrics/get-dashboard/service.server.ts
  metrics/set-logging/service.server.ts
  notifications/get-public/service.server.ts
  notifications/update/service.server.ts
  notifications/set-active/service.server.ts
  admin-session/verify/service.server.ts
  admin-logs/list/service.server.ts
  admin-logs/list/controller.remote.ts
  preferences/
  patch-notes/
  theme/

src/lib/server/
  prisma.ts
  generated/prisma/                     # Keep configured output location
  data/                                # Existing JSON datasets can stay here
src/lib/common/time.ts                  # Pure UTC helpers, safe in either environment
src/lib/common/random.ts                # Browser-safe dependency type only
src/lib/common/random.server.ts         # Server random-item implementation
src/lib/components/ui/                  # Existing UI primitives
src/routes/                            # Existing page route paths
tests/unit/features/                   # Mirrors use cases
tests/integration/
```

Do not create every file in advance. A small server use case can keep its private types and dependency interfaces in `service.server.ts`. Client use cases use `service.ts`. Put types needed on both sides in browser-safe `contracts.ts` files. A component with no business or persistence logic does not need a service or repository. Use `common` for reusable folders and modules throughout the target structure.

### Dependency direction

```text
remote controller -> focused service -> consumer-owned interfaces
                                      -> pure business helpers
remote controller -> use-case registry -> selected focused service
repository adapter -> Prisma / JSON / localStorage
dependencies.server.ts -> constructs one service with concrete dependencies
Svelte controller -> client services + injected remote function
```

Services do not import Svelte, `$app/*`, `@sveltejs/kit`, Prisma, browser globals, `fetch`, environment variables, or production singletons. Composition modules can import concrete resources but contain no selection, comparison, or progression rules.

### Enforced server-only boundaries

Every server-only implementation in the target structure must be under `$lib/server` or named `*.server.ts`. For feature-local files, consistently use the suffix. This includes business services, comparison/selection functions, daily lookup helpers, repositories, registries, dependency wiring, and server validation schemas. Pure business logic still gets the suffix when it is intended to run only on the server.

The protected directory is `$lib/server`; do not assume an arbitrary nested directory named `server` is protected. Existing Prisma generation and datasets stay under `$lib/server`. Framework entry points such as `+page.server.ts` already have the appropriate boundary.

Remote controllers use SvelteKit's special `.remote.ts` convention. They may import server-only services and registries while the client imports only their generated stubs. Do not rename them to `.remote.server.ts` or put unrelated exports in them.

Only deliberately browser-safe contracts, UTC helpers, UI metadata, and client use cases remain ordinary `.ts` files. Public types live in contracts, not in a server module imported by a component. Keep browser-safe and server exports in separate modules; a convenience barrel must not re-export a private implementation. Verify the boundary with a production build as well as import checks.

Use `$lib/...` consistently for new application imports. Existing `#lib` aliases can remain until their consumers migrate. Keep dataset producer paths stable unless a move is necessary, and update Python producers/tests together if it is.

## 4. Small interfaces and common code

### Consumer-owned interfaces

The service declares what it needs, not what the repository happens to offer. TypeScript's structural typing provides the useful part of Go's interface model here.

For example, the load service accepts a repository with two methods. The submit service accepts those two methods plus a counter increment. A concrete Prisma adapter can have all three. A unit test for loading only has to provide two.

Do not pass `PrismaClient`, a global `Dependencies` object, or a mode-wide repository interface to every service. Do not add methods to an interface merely because a sibling use case needs them. Use a plain injected function for a one-function dependency when an interface would add no clarity.

### Common pieces

| Common piece            | Why reuse it                                      | Keep outside it                            |
| ----------------------- | ------------------------------------------------- | ------------------------------------------ |
| `resolveDaily` helper   | Find or select/persist a daily record             | Mode comparison, metrics, client state     |
| `SubmitGuessService`    | Time capture, evaluation, win update, metrics     | Mode-specific clue algorithm               |
| `GetYesterdayService`   | Previous UTC day and answer-name lookup           | Current-game projection                    |
| Progress transitions    | Restore, accept result, streak/statistics updates | Svelte stores, DOM, image effects          |
| Presentation components | Existing shell, picker, stats and completion UI   | Assumptions about every mode's guess shape |

Loading currently varies enough that simple mode-specific load services are a better starting point than a generic loader with four type parameters. They still share `resolveDaily`. If two loaders become identical, extract the demonstrated common part then.

### Common contracts

File: `src/lib/features/games/contracts.ts`

```ts
export const GAME_MODE_IDS = [
	'weapon',
	'weapon-2',
	'map',
	'cosmetic',
	'unusual',
	'warpaint'
] as const;
export type GameModeId = (typeof GAME_MODE_IDS)[number];

export interface GuessInput {
	guess: string;
	numberOfGuesses: number;
}

export interface GuessResult {
	correct: boolean;
	guessedAt: string;
}

export type Evaluation<T> = { ok: true; value: T } | { ok: false; reason: 'invalid-guess' };
```

No common `name`, `thumbnail`, or union of every clue field is needed. Map can keep its nested name, and Weapon 2 can keep attributes. These IDs are public route/API IDs; `weapon_2` remains a separate legacy storage prefix.

File: `src/lib/common/time.ts`

```ts
// An internally produced YYYY-MM-DD UTC date.
export type DayKey = string;

export function utcDay(date: Date): DayKey {
	return date.toISOString().slice(0, 10);
}

export function previousUtcDay(date: Date): DayKey {
	const previous = new Date(date);
	previous.setUTCDate(previous.getUTCDate() - 1);
	return utcDay(previous);
}
```

The server chooses today's date. If a future endpoint accepts a date, validate it at the boundary. Keep the current Dayjs timestamp formatting initially so existing browser records remain comparable.

### Item-based randomness

Business rules ask for an item, not a random array index. Keep the dependency type browser-safe and its production implementation server-only.

File: `src/lib/common/random.ts`

```ts
export type GetRandomItem = <T>(items: readonly T[]) => T;
```

File: `src/lib/common/random.server.ts`

```ts
import { randomInt } from 'node:crypto';
import type { GetRandomItem } from './random';

export const getRandomItem: GetRandomItem = (items) => {
	if (items.length === 0) throw new Error('Cannot select a random item from an empty list');
	return items[randomInt(items.length)]!;
};
```

Index arithmetic is confined to this adapter. It samples uniformly without mutating the input. A deterministic test can inject `<T>(items: readonly T[]) => items[0]!` for a known nonempty fixture. Keep a separate numeric random dependency for continuous values or coordinates; do not allocate thousands of coordinate items just to use this helper.

### Common daily lookup

File: `src/lib/features/games/common/daily.server.ts`

```ts
import type { DayKey } from '$lib/common/time';

// This helper consumes both methods, and nothing else.
export interface DailyStore<Daily, Selection> {
	findDaily(day: DayKey): Promise<Daily | null>;
	saveDaily(day: DayKey, selection: Selection): Promise<Daily>;
}

export async function resolveDaily<Daily, Selection>(
	repo: DailyStore<Daily, Selection>,
	day: DayKey,
	choose: () => Selection,
	onSelected: (selection: Selection) => void
): Promise<Daily> {
	const existing = await repo.findDaily(day);
	if (existing) return existing;

	const selection = choose();
	const saved = await repo.saveDaily(day, selection);
	onSelected(selection);
	return saved;
}
```

`onSelected` is a small injected logging function. Its adapter handles asynchronous logging failures. Preserve existing event names and messages; Warpaint supplies a no-op because it currently does not log selection. It records an attempted selection, not a claim of exactly one event across concurrent writers.

The helper always uses the persisted result. Warpaint's upsert may return the row another request created. For the other tables, this helper does not provide atomic initialization; section 9 explains the schema constraint.

## 5. Submit a guess: complete server example

This example uses Cosmetic to show the full dependency path. All paths in code examples are proposed implementation files.

### The focused service

File: `src/lib/features/games/submit-guess/service.server.ts`

```ts
import type { DayKey } from '$lib/common/time';
import { utcDay } from '$lib/common/time';
import type { Evaluation, GameModeId, GuessInput } from '../contracts';
import { resolveDaily, type DailyStore } from '../common/daily.server';

export interface SubmitGuessRepository<Daily, Selection> extends DailyStore<Daily, Selection> {
	incrementWins(day: DayKey): Promise<void>;
}

export interface GuessMetrics {
	// Recording is best-effort. The implementation contains its failures.
	recordGuess(event: {
		mode: GameModeId;
		day: DayKey;
		attempt: number;
		correct: boolean;
	}): Promise<void>;
}

interface Dependencies<Daily, Selection, Feedback> {
	repo: SubmitGuessRepository<Daily, Selection>;
	choose: () => Selection;
	compare: (input: GuessInput, daily: Daily, day: DayKey) => Evaluation<Feedback>;
	now: () => Date;
	formatTimestamp: (date: Date) => string;
	metrics: GuessMetrics;
	mode: GameModeId;
	onSelected: (selection: Selection) => void;
}

export class SubmitGuessService<Daily, Selection, Feedback extends { correct: boolean }> {
	constructor(private readonly deps: Dependencies<Daily, Selection, Feedback>) {}

	async execute(input: GuessInput): Promise<Evaluation<Feedback & { guessedAt: string }>> {
		const now = this.deps.now();
		const day = utcDay(now);
		const daily = await resolveDaily(this.deps.repo, day, this.deps.choose, this.deps.onSelected);
		const result = this.deps.compare(input, daily, day);
		if (!result.ok) return result;

		if (result.value.correct) await this.deps.repo.incrementWins(day);
		await this.deps.metrics.recordGuess({
			mode: this.deps.mode,
			day,
			attempt: input.numberOfGuesses,
			correct: result.value.correct
		});

		return {
			ok: true,
			value: { ...result.value, guessedAt: this.deps.formatTimestamp(now) }
		};
	}
}
```

The business sequence is visible in `execute`. The service captures time once so selection, comparison, win updates, and metrics use the same day. Warpaint's deterministic clues use that captured day; Cosmetic's comparison can ignore the third argument. The dependency type cannot load an admin dashboard or mutate notifications.

The three generic types represent actual differences in persisted records, newly selected metadata, and feedback. Do not grow this into a configurable workflow with hooks for every future operation. A mode that needs a different submission workflow can have its own focused service.

Resolve-before-compare preserves lazy daily initialization for normal submissions. Warpaint currently rejects unknown catalog names before creating a row. Give its endpoint a focused `SubmitWarpaintGuessService` in `submit-guess/warpaint-service.server.ts`: its `execute` method validates the catalog name, then delegates to an injected instance of the common submit service. This preserves the ordering without adding lifecycle hooks to every mode or putting business validation in the remote controller. In all cases, rejected guesses must not increment wins or metrics.

### Cosmetic model and rules

File: `src/lib/features/games/cosmetic/model.server.ts`

```ts
export interface Cosmetic {
	name: string;
	image: string;
	usedBy: string;
}

export interface CosmeticSelection {
	name: string;
	thumbnail: string;
	rotation: number;
	usedBy: string;
}

export interface CosmeticDaily extends CosmeticSelection {
	hasWon: number;
}
```

File: `src/lib/features/games/cosmetic/contracts.ts`

```ts
export interface CosmeticFeedback {
	correct: boolean;
	name: string;
	thumbnail: string;
	usedBy?: string;
}
```

File: `src/lib/features/games/cosmetic/select-answer.server.ts`

```ts
import type { GetRandomItem } from '$lib/common/random';
import type { Cosmetic, CosmeticSelection } from './model.server';

export function selectCosmetic(
	catalog: readonly Cosmetic[],
	getRandomItem: GetRandomItem
): CosmeticSelection {
	const item = getRandomItem(catalog);
	return {
		name: item.name,
		thumbnail: item.image,
		usedBy: item.usedBy,
		rotation: getRandomItem([0, 90, 180, 270])
	};
}
```

Check nonempty catalogs at startup; the random-item adapter also rejects an empty list if that invariant is broken later. The rotation list preserves the existing equally likely quarter-turn choices. Dataset loading belongs at the storage/composition boundary. Services receive readonly domain data and do not import JSON files themselves.

File: `src/lib/features/games/submit-guess/cosmetic.server.ts`

```ts
import type { Evaluation, GuessInput } from '../contracts';
import type { Cosmetic, CosmeticDaily } from '../cosmetic/model.server';
import type { CosmeticFeedback } from '../cosmetic/contracts';

export function compareCosmetic(
	input: GuessInput,
	daily: CosmeticDaily,
	catalog: readonly Cosmetic[]
): Evaluation<CosmeticFeedback> {
	const guessed = catalog.find((item) => item.name === input.guess);
	const answer = catalog.find((item) => item.name === daily.name);
	return {
		ok: true,
		value: {
			correct: input.guess === daily.name,
			name: guessed?.name ?? '',
			thumbnail: guessed?.image ?? '',
			usedBy: input.numberOfGuesses >= 9 ? (answer?.usedBy ?? daily.usedBy) : undefined
		}
	};
}
```

This pure function owns Cosmetic's comparison and clue rule. It is within the submit use case, not hidden inside a mode application factory. It preserves the current unknown-name fallback. A transport validation improvement can reject bad input with a useful message, but must not silently change valid-name matching or clue thresholds.

### Concrete repository, narrow consumers

File: `src/lib/features/games/repositories/cosmetic.prisma.server.ts`

```ts
import type { PrismaClient } from '$lib/server/generated/prisma/client';
import type { DayKey } from '$lib/common/time';
import type { CosmeticDaily, CosmeticSelection } from '../cosmetic/model.server';

export function createCosmeticRepository(db: Pick<PrismaClient, 'dailyCosmetics'>) {
	const date = (day: DayKey) => new Date(`${day}T00:00:00.000Z`);
	const project = (row: CosmeticDaily): CosmeticDaily => ({
		name: row.name,
		thumbnail: row.thumbnail,
		rotation: row.rotation,
		usedBy: row.usedBy,
		hasWon: row.hasWon
	});

	return {
		async findDaily(day: DayKey): Promise<CosmeticDaily | null> {
			const row = await db.dailyCosmetics.findFirst({ where: { selectedAt: date(day) } });
			return row ? project(row) : null;
		},
		async saveDaily(day: DayKey, selection: CosmeticSelection): Promise<CosmeticDaily> {
			return project(
				await db.dailyCosmetics.create({
					data: { selectedAt: date(day), ...selection }
				})
			);
		},
		async incrementWins(day: DayKey): Promise<void> {
			await db.dailyCosmetics.updateMany({
				where: { selectedAt: date(day) },
				data: { hasWon: { increment: 1 } }
			});
		}
	};
}
```

No `implements BigGameRepository` declaration is necessary. The returned object structurally satisfies the interfaces that different services consume. The service sees its declared subset; tests can provide that subset only. Repository implementation sharing is useful even when consumer interfaces stay separate.

Keep deprecated required fields such as `thumbnail` populated. They also serve as fallbacks for old records. Test `@db.Date` matching against PostgreSQL before replacing the existing Dayjs conversions.

### Wire only this use case

File: `src/lib/features/games/submit-guess/cosmetic.dependencies.server.ts`

```ts
import dayjs from '$lib/configs/dayjsConfig';
import { getRandomItem } from '$lib/common/random.server';
import { db } from '$lib/server/prisma';
import catalog from '$lib/server/data/cosmetics.json';
import { createCosmeticRepository } from '../repositories/cosmetic.prisma.server';
import { selectCosmetic } from '../cosmetic/select-answer.server';
import { compareCosmetic } from './cosmetic.server';
import { SubmitGuessService } from './service.server';
import { recordGameGuess } from '$lib/features/metrics/record-guess/dependencies.server';
import { logCosmeticSelection } from '../cosmetic/selection-log.server';

export const submitCosmeticGuessService = new SubmitGuessService({
	repo: createCosmeticRepository(db),
	choose: () => selectCosmetic(catalog, getRandomItem),
	compare: (input, daily) => compareCosmetic(input, daily, catalog),
	now: () => new Date(),
	formatTimestamp: (date) => dayjs.utc(date).format(),
	metrics: { recordGuess: (event) => recordGameGuess.execute(event) },
	mode: 'cosmetic',
	onSelected: logCosmeticSelection
});
```

The metrics dependency exports one focused service. `cosmetic/selection-log.server.ts` is a tiny logging adapter for the existing Cosmetic event/message, with failures contained. Neither is a mode-wide business object. Section 10 describes their extraction.

Creating another lightweight repository wrapper around the same Prisma client is fine. Share the client, not a request or player state object. There is no need to invent a container to avoid a few constructor calls.

### Remote controller

File: `src/lib/features/games/submit-guess/input-schema.server.ts`

```ts
import * as v from 'valibot';

export const guessInputSchema = v.strictObject({
	guess: v.string(),
	numberOfGuesses: v.pipe(
		v.number(),
		v.integer(),
		v.minValue(1),
		v.maxValue(Number.MAX_SAFE_INTEGER)
	)
});
```

Valibot supplies Standard Schema validation for SvelteKit. It is not currently installed; add it during implementation with `pnpm add valibot`. Do not add it just to read this plan. Keep mode-specific catalog validation in the use case, and do not globally trim or lowercase guesses.

File: `src/lib/features/games/submit-guess/cosmetic.remote.ts`

```ts
import { command } from '$app/server';
import { error } from '@sveltejs/kit';
import { guessInputSchema } from './input-schema.server';
import { submitCosmeticGuessService } from './cosmetic.dependencies.server';

export const submitCosmeticGuess = command(guessInputSchema, async (input) => {
	const result = await submitCosmeticGuessService.execute(input);
	if (!result.ok) error(400, 'Please select a cosmetic from the list.');
	return result.value;
});
```

One endpoint calls one service. The controller does not select answers, compute clues, increment counters, or record metrics. Export remote functions statically so SvelteKit can transform them and TypeScript can infer each result. A static remote function may look up a validated mode in a registry, as yesterday's query does below; do not generate remote exports dynamically by iterating that registry.

## 6. Load a game and get yesterday: independent services

These are separate use cases with separate dependencies. They do not access the submit service or a mode-wide application. Loading keeps a typed per-mode query; yesterday uses one query and a registry because its contract is uniform.

### Load Cosmetic data

File: `src/lib/features/games/load-game/cosmetic-service.server.ts`

```ts
import { utcDay } from '$lib/common/time';
import { resolveDaily, type DailyStore } from '../common/daily.server';
import type { Cosmetic, CosmeticDaily, CosmeticSelection } from '../cosmetic/model.server';

interface Dependencies {
	repo: DailyStore<CosmeticDaily, CosmeticSelection>;
	catalog: readonly Cosmetic[];
	choose: () => CosmeticSelection;
	now: () => Date;
	onSelected: (selection: CosmeticSelection) => void;
}

export class LoadCosmeticGameService {
	constructor(private readonly deps: Dependencies) {}

	async execute() {
		const daily = await resolveDaily(
			this.deps.repo,
			utcDay(this.deps.now()),
			this.deps.choose,
			this.deps.onSelected
		);
		const answer = this.deps.catalog.find((item) => item.name === daily.name);
		return {
			current: {
				cosmetic: {
					thumbnail: answer?.image ?? daily.thumbnail,
					rotation: daily.rotation
				},
				numbersOfCorrectGuesses: daily.hasWon
			},
			options: this.deps.catalog.map(({ name, image }) => ({ name, thumbnail: image }))
		};
	}
}
```

The projection is load-specific business logic and lives in this service. It returns neither the answer name nor an unrevealed class clue. There is no `incrementWins` method in its repository interface and no metrics dependency.

Keep the legacy counter spelling while migrating if that simplifies adapters. Public DTOs can later be normalized without changing table columns or rewriting stored guesses. Weapon's old guess response also contains a win count that the current engine does not consume; a legacy HTTP adapter can add it while the new transport omits redundant data. Verify all consumers before removing any field.

File: `src/lib/features/games/load-game/cosmetic.dependencies.server.ts`

```ts
import { getRandomItem } from '$lib/common/random.server';
import { db } from '$lib/server/prisma';
import catalog from '$lib/server/data/cosmetics.json';
import { createCosmeticRepository } from '../repositories/cosmetic.prisma.server';
import { selectCosmetic } from '../cosmetic/select-answer.server';
import { logCosmeticSelection } from '../cosmetic/selection-log.server';
import { LoadCosmeticGameService } from './cosmetic-service.server';

export const loadCosmeticGameService = new LoadCosmeticGameService({
	repo: createCosmeticRepository(db),
	catalog,
	choose: () => selectCosmetic(catalog, getRandomItem),
	now: () => new Date(),
	onSelected: logCosmeticSelection
});
```

File: `src/lib/features/games/load-game/cosmetic.remote.ts`

```ts
import { query } from '$app/server';
import { loadCosmeticGameService } from './cosmetic.dependencies.server';

export const getCosmeticGame = query(() => loadCosmeticGameService.execute());
```

### Get yesterday's answer through a use-case registry

File: `src/lib/features/games/get-yesterday/service.server.ts`

```ts
import { previousUtcDay } from '$lib/common/time';
import { resolveDaily, type DailyStore } from '../common/daily.server';

// The controller needs only this operation from any registered service.
export interface GetYesterdayAnswer {
	execute(): Promise<string>;
}

interface Dependencies<Daily, Selection> {
	repo: DailyStore<Daily, Selection>;
	choose: () => Selection;
	now: () => Date;
	onSelected: (selection: Selection) => void;
}

export class GetYesterdayService<
	Daily extends { name: string },
	Selection
> implements GetYesterdayAnswer {
	constructor(private readonly deps: Dependencies<Daily, Selection>) {}

	async execute(): Promise<string> {
		const daily = await resolveDaily(
			this.deps.repo,
			previousUtcDay(this.deps.now()),
			this.deps.choose,
			this.deps.onSelected
		);
		return daily.name;
	}
}
```

This service needs a write method because the current application lazily creates a missing yesterday record. A read-only repository interface would misrepresent that behavior. Each adapter satisfies the common `DailyStore` contract with its own typed record and selection metadata. The registry only sees `GetYesterdayAnswer`, so those different types do not escape into the controller.

File: `src/lib/features/games/get-yesterday/cosmetic.dependencies.server.ts`

```ts
import { getRandomItem } from '$lib/common/random.server';
import { db } from '$lib/server/prisma';
import catalog from '$lib/server/data/cosmetics.json';
import { createCosmeticRepository } from '../repositories/cosmetic.prisma.server';
import { selectCosmetic } from '../cosmetic/select-answer.server';
import { logCosmeticSelection } from '../cosmetic/selection-log.server';
import { GetYesterdayService } from './service.server';

export const getYesterdayCosmeticService = new GetYesterdayService({
	repo: createCosmeticRepository(db),
	choose: () => selectCosmetic(catalog, getRandomItem),
	now: () => new Date(),
	onSelected: logCosmeticSelection
});
```

The other five `get-yesterday/<mode>.dependencies.server.ts` files construct the same service with their corresponding repositories and selection rules. Use `weapon-two` in filenames and `weapon-2` as the public mode key. These bindings stay private to this operation; none exports load or guess services.

File: `src/lib/features/games/get-yesterday/registry.server.ts`

```ts
import type { GameModeId } from '../contracts';
import type { GetYesterdayAnswer } from './service.server';
import { getYesterdayWeaponService } from './weapon.dependencies.server';
import { getYesterdayWeaponTwoService } from './weapon-two.dependencies.server';
import { getYesterdayMapService } from './map.dependencies.server';
import { getYesterdayCosmeticService } from './cosmetic.dependencies.server';
import { getYesterdayUnusualService } from './unusual.dependencies.server';
import { getYesterdayWarpaintService } from './warpaint.dependencies.server';

export const yesterdayServices = {
	weapon: getYesterdayWeaponService,
	'weapon-2': getYesterdayWeaponTwoService,
	map: getYesterdayMapService,
	cosmetic: getYesterdayCosmeticService,
	unusual: getYesterdayUnusualService,
	warpaint: getYesterdayWarpaintService
} satisfies Record<GameModeId, GetYesterdayAnswer>;
```

File: `src/lib/features/games/get-yesterday/input-schema.server.ts`

```ts
import * as v from 'valibot';
import { GAME_MODE_IDS } from '../contracts';

export const gameModeSchema = v.picklist(GAME_MODE_IDS);
```

File: `src/lib/features/games/get-yesterday/controller.remote.ts`

```ts
import { query } from '$app/server';
import { gameModeSchema } from './input-schema.server';
import { yesterdayServices } from './registry.server';

export const getYesterdayAnswer = query(gameModeSchema, (mode) => {
	return yesterdayServices[mode].execute();
});
```

The schema rejects unsupported mode values before lookup. The registry's `satisfies` check catches a missing mode or incompatible service at compile time. The client gets `Promise<string>`-compatible query results for every mode without a cast or result union. Query arguments distinguish cache entries, so `getYesterdayAnswer('map')` and `getYesterdayAnswer('cosmetic')` do not share a cache key.

The lookup belongs to the controller; the business service still receives ordinary injected dependencies and knows nothing about a registry. Construct stateless instances once, and call the injected clock on each execution. Do not cache yesterday's date or answer in the registry. No current request, cookie, or player progress is captured there.

Some explicit wiring remains, but six public yesterday endpoints disappear. If repeated resource setup starts drifting, extract a small common clock/catalog module. Do not introduce a global mode application object or move selection rules into a repository to eliminate a few constructor arguments.

### Where this pattern stops

Use another registry when a use case has genuinely interchangeable inputs and outputs, such as a separately exposed win count. A registry is not useful if its interface needs many optional methods, its results become bags of optional clue fields, or the controller needs business branches for every mode. Keep typed per-mode load and submit endpoints in those cases. A new mode with no daily answer need not implement yesterday at all: give that registry its own narrower supported-mode union and matching schema when that requirement appears.

## 7. Client use cases and presentation

Use the same separation in the browser. Svelte controllers own reactive state and interaction timing. Plain services own restoration, accepted-guess transitions, and statistics. Repositories own browser storage.

Client-only use cases do not need server endpoints. The one-endpoint rule applies to remotely invoked operations, not local computations such as formatting share text.

| Client use case          | Dependencies                                                  | Result                                    |
| ------------------------ | ------------------------------------------------------------- | ----------------------------------------- |
| Restore progress         | Saved snapshot, current time, initial mode clues              | Restored progress and phase               |
| Record an accepted guess | Current progress, server result, small mode mapping functions | Next progress, including a win if correct |
| Clear statistics         | A repository exposing only `clearStatistics`                  | Existing settings action completes        |
| Build share text         | Mode label, guesses, streak                                   | Existing share text                       |

### Progress transition example

File: `src/lib/features/games/common/progress.ts`

```ts
export interface Progress<StoredGuess, Extra> {
	guesses: StoredGuess[];
	lastEvent: { event: 'won' | 'guessed'; date: string } | null;
	streak: number;
	stats: Array<number | null>;
	extra: Extra;
}
```

File: `src/lib/features/games/record-guess/service.ts`

```ts
import type { GuessResult } from '../contracts';
import type { Progress } from '../common/progress';

interface Dependencies<Result, StoredGuess, Extra> {
	toStoredGuess: (result: Result) => StoredGuess;
	updateExtra: (extra: Extra, result: Result) => Extra;
}

export class RecordGuessService<Result extends GuessResult, StoredGuess, Extra> {
	constructor(private readonly deps: Dependencies<Result, StoredGuess, Extra>) {}

	execute(current: Progress<StoredGuess, Extra>, result: Result): Progress<StoredGuess, Extra> {
		const guesses = [this.deps.toStoredGuess(result), ...current.guesses];
		const stats = [...current.stats];
		if (result.correct) {
			const bucket = guesses.length - 1;
			stats[bucket] = (stats[bucket] ?? 0) + 1;
		}
		return {
			guesses,
			lastEvent: { event: result.correct ? 'won' : 'guessed', date: result.guessedAt },
			streak: current.streak + (result.correct ? 1 : 0),
			stats,
			extra: this.deps.updateExtra(current.extra, result)
		};
	}
}
```

The service records a confirmed result immediately. Animation is a presentation concern. This improves the current behavior where leaving during the victory timer can lose the statistics update. A restored win never goes through this service again.

File: `src/lib/features/games/record-guess/cosmetic.ts`

```ts
import type { CosmeticFeedback } from '../cosmetic/contracts';
import type { GuessResult } from '../contracts';
import { RecordGuessService } from './service';

type Result = CosmeticFeedback & GuessResult;
type Extra = { usedBy: string | null };

export function createRecordCosmeticGuessService() {
	return new RecordGuessService<Result, Result, Extra>({
		toStoredGuess: (result) => result,
		updateExtra: (extra, result) => ({ usedBy: result.usedBy ?? extra.usedBy })
	});
}
```

Weapon 2 maps results to `{ name, correct }` and keeps clues/correct answer in extra state. Map keeps its nested response and revealed name. Warpaint stores clues in its responses. These are small mappings, not plugins implementing unrelated hooks.

### Storage responsibility

`repositories/progress.local-storage.ts` accepts an injected `Storage`-like object and an explicit prefix plus extra-field mapping. It reads existing keys, saves accepted results, and exposes separate clear/reset methods where needed. Each service/controller types its dependency to only the methods it calls.

Keep storage access out of module initialization and SSR. Initialize browser state on mount, or use a browser-safe placeholder until then. Read legacy data before making reset writes. A failed network submission writes nothing, including no new stats key. Write statistics only on a confirmed win or an explicit clear operation.

Saving several legacy keys is not an atomic transaction. Preserve their format and make writes synchronous once the response is accepted. Report storage failures separately from network failures; a win already accepted by the server must not be presented as an invitation to resubmit. Continue in memory and tell the player that progress may not survive a refresh. Do not claim durable exactly-once behavior.

### Svelte submission controller

File: `src/lib/features/games/submit-guess/client-controller.svelte.ts`

The controller should expose one submission operation plus reactive pending/error/reveal state. Its implementation follows this sequence:

1. Reject interaction while a request is pending or a win is already accepted.
2. Call an injected `(input: GuessInput) => Promise<Result>` transport.
3. Feed a successful response through `RecordGuessService.execute` once.
4. Save the accepted progress immediately through the storage adapter.
5. Update the community display once for a win. Do not also add a server-refreshed increment.
6. Delay only visual reveal/dialog opening, respecting reduced motion.
7. On failure, keep the selected input and show a recoverable inline error.

Use a narrow `try/catch` around the remote request, then handle storage failure separately. Do not use one catch that labels every exception as a failed guess submission.

A component owns the controller instance and cancels presentation timers on teardown. If an in-flight response arrives after navigation, save its accepted result with the captured mode/day context but do not open a dialog or mutate the unmounted view. Serialize submissions within that instance. Server-wide cross-tab deduplication is not available with the existing schema.

### Restoration rules

Extract the current rules into `restore-progress/service.ts` and test them independently:

- A same-day win restores the completed view without another stats increment or automatic victory dialog.
- A yesterday win preserves the streak while preparing today's guesses.
- An older win resets the streak. Statistics remain across days.
- The current implementation resets streak when the last event is `guessed`, including a same-day reload. Preserve that scoring rule unless separately changed as a game-rule decision.
- Reset day-specific clues with the game that owns them. Fix stale Unusual series display as a consistency improvement, while retaining the clue threshold.
- Test the existing mixed local/UTC date comparisons before changing them. Use explicit UTC day boundaries consistently once the expected outcomes are established.

### Thin page and common presentation

File: `src/routes/(app)/game-modes/cosmetic/+page.svelte`

```svelte
<script lang="ts">
	import CosmeticGame from '$lib/features/games/ui/cosmetic/CosmeticGame.svelte';
	import { getCosmeticGame } from '$lib/features/games/load-game/cosmetic.remote';
	import { getYesterdayAnswer } from '$lib/features/games/get-yesterday/controller.remote';
	import { submitCosmeticGuess } from '$lib/features/games/submit-guess/cosmetic.remote';

	const game = getCosmeticGame();
	const yesterday = getYesterdayAnswer('cosmetic');
</script>

<CosmeticGame {game} {yesterday} submitGuess={submitCosmeticGuess} />
```

`CosmeticGame` handles query status, mounts the storage/controller dependencies, and renders the existing visuals. It does not implement comparison, streak, or hint-unlock rules. The same view can accept a fake promise-returning submit function in tests.

Refactor `GameShell` to accept presentation values and snippets rather than inspect guesses for a string name/image key. Keep the current card, spacing, typography, decoration, and content. A dialog snippet or explicit victory view model handles Map and Weapon 2 without a mode switch in the shell. Preserve their existing visual differences instead of forcing them through a different layout.

Keep metadata plain. Labels, page paths, storage prefixes, icons, next-mode links, and new-mode dates belong in `mode-metadata.ts`. Build homepage progress summaries per view rather than instantiating `useStats` at module scope.

## 8. Loading, errors, and interaction improvements

These are planned improvements, not compatibility regressions to preserve.

| Area             | Proposed behavior                                                                      | Acceptance check                                                             |
| ---------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Initial loading  | Keep the page shell visible; delay a layout-matching skeleton briefly to avoid flicker | Slow load has no large layout jump; fast load has no flashing skeleton       |
| Independent data | Load current game/options separately from yesterday's answer                           | A failed yesterday lookup does not block guessing                            |
| Read failure     | Inline message beside the affected section with a retry button                         | Retry uses the query, preserves progress, and does not reload the whole page |
| Guess pending    | Immediate busy feedback on input/shortlist; prevent duplicate submission               | Rapid Enter/click sends one request                                          |
| Guess failure    | Keep input, show an inline explanation, allow deliberate retry                         | No local progress or statistics update on rejection                          |
| Accepted win     | Save progress before presentation delay; disable further guesses                       | Navigating during the animation keeps the win                                |
| Storage failure  | Keep the accepted result in memory and explain persistence failure                     | Do not send the guess again automatically                                    |
| Reduced motion   | Apply a common policy to all modes' reveals and dialogs                                | No forced multi-second wait when reduced motion is enabled                   |
| Accessibility    | Label errors, expose busy state, retain focus, restore focus after dialogs             | Keyboard and screen-reader flows remain usable                               |
| Daily rollover   | Before the next submission on a stale day, refresh and restore the correct day's state | Old clues and guesses are not mixed into the next puzzle                     |

Error text can improve. Avoid generic toasts as the only action feedback. Failed reads can retry automatically only where harmless; guess commands must not retry automatically because the server may already have incremented a counter.

### Remote-query behavior

- Keep current-game and yesterday queries independent. The cosmetic example combines options/current because options come from an in-memory catalog, not a second slow remote dependency. Split them if a future catalog actually needs independent loading.
- Queries may lazily initialize a daily row, matching current GET behavior. Initialization must not record a game start or guess. Read refreshes never increment metrics/wins.
- Scope handles to a page instance. Refresh cached daily data when returning to a mode, without blanking already loaded sections unnecessarily.
- Use the installed `ready`, `current`, `loading`, `error`, and `refresh()` query APIs in framework controllers. Services have no query-handle dependency.
- Keep current answers out of build-time prerendered data. Do not add long-lived public caching to today's puzzle.
- Decide one owner for community-count updates. Initially use load count plus one local increment for a confirmed win; later reads replace the count rather than add it.
- A server page load may call the same focused service directly for route-level rendering or authorization. It should not fetch the app's own HTTP endpoints.

### Rollover without corrupting progress

Return a server-owned day identifier with current-game data when implementing the stale-day check. Keep it as UI/session metadata rather than rewriting stored guesses. A client clock is a prompt to refresh, not authority over the server's puzzle date.

On focus or before submitting after a suspected day change, refresh the current game and reconcile progress before enabling guesses. To close the race where the server changes day between refresh and submit, add an optional expected-day field to the command contract and have the service reject a mismatched day before evaluation or writes. The client then refreshes and asks the player to submit against the new puzzle. This is a focused interaction improvement to implement with tests; it is omitted from the baseline service example to keep that example about the architectural boundary.

Keep stale responses associated with their captured day. Do not apply yesterday's delayed response to a newly initialized game. Preserve historical stats and do not silently discard an accepted win.

## 9. Storage and new game modes

### Explicit repositories for the existing schema

| Mode     | Prisma delegate   | Additional persisted fields       |
| -------- | ----------------- | --------------------------------- |
| Weapon   | `dailyWeapons`    | None                              |
| Weapon 2 | `dailyWeaponsTwo` | None                              |
| Map      | `dailyMaps`       | `startingPosX`, `startingPosY`    |
| Cosmetic | `dailyCosmetics`  | `thumbnail`, `rotation`, `usedBy` |
| Unusual  | `dailyUnusuals`   | `thumbnail`, `rotation`, `series` |
| Warpaint | `dailyWarpaint`   | Crop remains catalog-backed       |

Only `DailyWarpaint.selectedAt` is unique. Keep its no-op-update upsert and use the stored row returned by it. Never overwrite an existing answer or reset its counters during initialization.

The other five tables allow duplicate dates. Initially preserve their `findFirst`, `create`, and date-scoped `updateMany` behavior. Do not invent `findUnique({ selectedAt })`, change the schema, or silently deduplicate old rows.

If concurrent initialization needs hardening, a PostgreSQL transaction-scoped advisory lock keyed by mode/day can serialize cooperating writers without schema changes. Every writer must participate; an in-memory mutex is insufficient across Node processes. This is a separate storage change with multi-connection tests, not a generic repository abstraction or a prerequisite for extracting services. Existing duplicates still need an explicit policy.

Keep `hasWon` separate from metrics wins. Turning metrics off must not disable community counters. The anonymous schema has no durable per-player idempotency key, so neither DI nor remote functions can guarantee exactly-once server wins after a lost response.

### Adding a mode that fits daily guessing

1. Define its result/model and selection/comparison functions.
2. Choose a storage strategy compatible with the frozen schema.
3. Wire a `SubmitGuessService` instance to the small dependencies it needs.
4. Add a focused load service and a `GetYesterdayService` instance where applicable.
5. Register it in uniform operations such as `getYesterdayAnswer(mode)`. Add a dedicated static endpoint where its contract or workflow needs one.
6. Add its view, progress mappings, metadata, and share formatting.
7. Run the common workflow tests, registry routing tests, and mode-rule tests.

The common services should not need new mode branches. Reusing the same implementation is useful; making every mode implement a giant interface is not.

### Adding something completely different

A timed sequence game can have `start-round`, `submit-sequence`, and `finish-round` use cases. An audio mode can have a `reveal-clip` use case with its own small clip-reader interface. Each remote action has a focused service. They can reuse UI, metrics, clocks, and storage conventions without using the daily-guess service.

Use a query for readonly operations and a command for actions that consume an attempt or persist state. Do not add an `action` switch to the common guess payload. Do not invent these services until an actual mode needs them.

### Schema limit

A new deterministic date-based mode can use readonly assets and local progress without a new table. Aggregate metrics can use a new mode ID because the stored `gameMode` field is a string.

A new mode needing durable multiplayer sessions, per-player server progress, or a new persisted daily record requires a later schema/storage decision. The architecture makes it possible to add that dependency; it cannot make the current tables support arbitrary state. Do not overload an unrelated daily table or encode a new database into its `name` column.

## 10. Other application features

Apply the same use-case boundary to the rest of the app without manufacturing layers for simple UI.

### Metrics and logs

- `RecordGameGuessService` owns attempt normalization, enabled-setting checks, increments, and failure containment. Its repository interface exposes only reading that setting and upserting the relevant row.
- `GetDashboardService` owns month selection and aggregation. Its repository reads rows for bounds; it cannot toggle logging or write guesses.
- `SetMetricsLoggingService` writes the existing `AdminSettings` row with ID 1.
- Page-view recording stays a separate internal use case. Currently `/patch-notes` invokes it; do not add site-wide tracking as a side effect of this refactor.
- Selection logging uses the existing `Logs` table. Preserve event/message meaning, and handle rejected logging promises.
- `ListAdminLogsService` owns limit/cursor normalization and the result page. Preserve descending ID order, exclusive `afterId`, default 30, maximum 100, `limit + 1` lookahead, and ISO timestamps.

Reuse the pure calculations in `src/lib/server/metricsUtils.ts`. Preserve starts at attempt 1, accepted guesses, wins, total guesses to win, month boundaries, and default-enabled behavior. Supply the captured submission day to the recording use case.

Internal metric writes and logging do not need public endpoints just to satisfy a folder convention.

### Admin and notifications

- Each protected query/command checks authorization at its controller boundary. A protected page does not automatically protect remote functions.
- Controllers read cookies and use `getRequestEvent()` inside the callback. Never capture cookies/request events in singleton dependencies.
- Preserve the `tf2dle_admin` cookie, seven-day lifetime, root path, strict SameSite, HTTP-only behavior, production secure flag, and cleanup of the old `/admin` cookie path.
- Preserve disabled-admin 404s and unauthenticated redirects. Password/token verification services receive clock/signing dependencies instead of reading framework state.
- Login/logout can remain thin route actions where that keeps progressive enhancement and redirects simple. Prefer remote functions for new interactive operations; do not rewrite a working form solely to remove an action file.
- Move the four existing notification use cases as focused services with their own repository subsets. Preserve row ID, versions, levels, edit restrictions while enabled, disabled/missing fallbacks, and dismissal storage.
- Root layout notification loading can call `GetPublicNotificationService` directly. Its repository does not need notification update methods.

### Preferences, sharing, and presentation

Keep colorblind cookies and the HTML transform, timer visibility, seasonal settings, muted patch-note notifications, theme behavior, and existing settings keys. Improve feedback where useful without changing what the setting means.

Share formatting stays pure and retains labels, links, grid order, and emoji output. Clipboard interaction can get better pending/error feedback. Keep patch-note content with its feature and UI primitives under `components/ui`; neither needs an artificial repository layer.

Keep static assets, fallback pages, deployment, and Python dataset tools working. Update their paths only when necessary.

## 11. Migration sequence

### Phase 0: Establish contracts and improvements

- Capture game-rule fixtures for all modes, existing storage payloads, and visual baselines for desktop/mobile.
- Identify protected business behavior separately from allowed UX changes.
- Write acceptance cases for partial loading, inline retry, duplicate submission, reduced motion, navigation during a win, and stale-day handling.
- Capture time-zone, invalid-input, and old-row edge cases before changing their implementation.

Exit: tests describe what must stay and what should improve. They do not freeze an inconvenient loading/error implementation as a requirement.

### Phase 1: Extract one focused server use case

Start with `submitCosmeticGuess`, not a whole Cosmetic application service.

- Introduce its service, consumer-owned repository interface, pure comparison/selection rules, and concrete adapter. Name server-only files `.server.ts` from the start.
- Extract the small daily helper when the flow needs it.
- Keep the current REST endpoint as a temporary controller over the same service.
- Inject clock, item-based randomness, metrics, and logging. Test the service without framework/global mocks and keep numeric randomness confined to cases that need it.

Exit: submission business behavior matches, with no schema change or new mode-wide object.

### Phase 2: Complete the Cosmetic slice

- Add the independent load service and its typed remote query.
- Add the common `getYesterdayAnswer(mode)` query, validated mode schema, and server-only registry. Bind already extracted services as modes migrate; use narrow server-only adapters over unmigrated implementations temporarily rather than duplicating their rules. Replace those adapters in phase 3.
- Add the remote submit command and migrate the page's transport.
- Extract client restore/record progress services and storage mapping.
- Keep the existing visuals while implementing loading/retry/submission improvements.
- Replace the Cosmetic browser tests' REST interception with the new test seam.

Exit: all three server operations have distinct service/dependency boundaries; the single yesterday query routes correctly without leaking one mode's data into another. Persisted progress restores and improved interactions pass their acceptance tests.

### Phase 3: Reuse across modes

Migrate Unusual, Weapon, Map, Weapon 2, then Warpaint. This tests similar icon behavior, comparison grids, nested feedback, separate stored clues, and unique-date persistence in turn.

Reuse the common services where they fit. Replace temporary yesterday bindings with configured `GetYesterdayService` instances. Use a small dedicated service for a real workflow difference rather than adding hooks and flags to the common one. Keep catalog masking immutable so Weapon 2 does not mutate the common weapon dataset.

Exit: duplication is reduced in workflows and persistence handling, while each use case remains easy to read. Registries select implementations without business branches in controllers. No common core has accumulated a switch over every game mode.

### Phase 4: Finish presentation and remaining features

- Adapt the shell to values/snippets without altering the established layout.
- Replace module-global progress stores in metadata with per-view controllers.
- Move metrics, notifications, admin logs, authentication, sharing, and preferences into focused use cases.
- Apply consistent loading/error behavior and accessible feedback across modes.

Exit: existing routes, visuals, game rules, settings, auth, notifications, and metrics work; the documented interaction improvements are visible and tested.

### Phase 5: Remove duplicate paths

- Remove old REST endpoints when no browser, test, or documented caller needs them.
- Remove old multi-method game services, duplicated page logic, obsolete composables, and unused DTOs.
- Update test setup and docs. Update dataset producers only if their files moved.
- Verify service import boundaries and the production remote-function build.

Exit: one business implementation per use case, no schema/migration diff, no abandoned transport adapters, and all required checks pass.

### Rollback

During migration, legacy HTTP and remote controllers call the same focused service. Switching a page back does not change answer selection or browser storage. Do not dual-submit a guess to compare implementations; both would mutate counters. Compare pure rule outputs and fixtures instead.

## 12. Verification and test examples

### Small-interface unit test

File: `tests/unit/features/games/submit-cosmetic-guess.test.ts`

```ts
import { expect, it } from 'vitest';
import { SubmitGuessService } from '$lib/features/games/submit-guess/service.server';
import { compareCosmetic } from '$lib/features/games/submit-guess/cosmetic.server';
import type { CosmeticDaily, CosmeticSelection } from '$lib/features/games/cosmetic/model.server';

it('reveals the class at attempt nine and counts only a correct guess', async () => {
	const selection: CosmeticSelection = {
		name: 'Team Captain',
		thumbnail: 'captain',
		usedBy: 'Soldier',
		rotation: 0
	};
	let daily: CosmeticDaily = { ...selection, hasWon: 0 };
	const catalog = [
		{ name: 'Team Captain', image: 'captain', usedBy: 'Soldier' },
		{ name: 'Other Hat', image: 'other', usedBy: 'Scout' }
	];
	const outcomes: boolean[] = [];
	const service = new SubmitGuessService({
		repo: {
			findDaily: async () => daily,
			saveDaily: async (_day, value: CosmeticSelection) => (daily = { ...value, hasWon: 0 }),
			incrementWins: async () => {
				daily = { ...daily, hasWon: daily.hasWon + 1 };
			}
		},
		choose: () => selection,
		compare: (input, answer) => compareCosmetic(input, answer, catalog),
		now: () => new Date('2026-10-18T12:00:00Z'),
		formatTimestamp: (date) => date.toISOString(),
		mode: 'cosmetic',
		metrics: {
			recordGuess: async (event) => {
				outcomes.push(event.correct);
			}
		},
		onSelected: () => {}
	});

	const early = await service.execute({ guess: 'Other Hat', numberOfGuesses: 8 });
	const ninth = await service.execute({ guess: 'Other Hat', numberOfGuesses: 9 });
	await service.execute({ guess: 'Team Captain', numberOfGuesses: 10 });

	expect(early.ok && early.value.usedBy).toBeUndefined();
	expect(ninth.ok && ninth.value.usedBy).toBe('Soldier');
	expect(daily.hasWon).toBe(1);
	expect(outcomes).toEqual([false, false, true]);
});
```

There is no fake application object, Prisma mock, framework bootstrap, or global time mocking. A load-service test can supply just `findDaily` and `saveDaily`, and assert that public data excludes the answer and unrevealed clue.

### Deterministic item selection

File: `tests/unit/features/games/select-cosmetic.test.ts`

```ts
import { expect, it } from 'vitest';
import type { GetRandomItem } from '$lib/common/random';
import { getRandomItem } from '$lib/common/random.server';
import { selectCosmetic } from '$lib/features/games/cosmetic/select-answer.server';

it('uses the injected selector for both the answer and quarter-turn rotation', () => {
	const firstItem: GetRandomItem = (items) => items[0]!;
	const catalog = [
		{ name: 'First hat', image: 'first', usedBy: 'Scout' },
		{ name: 'Second hat', image: 'second', usedBy: 'Soldier' }
	];
	expect(selectCosmetic(catalog, firstItem)).toEqual({
		name: 'First hat',
		thumbnail: 'first',
		usedBy: 'Scout',
		rotation: 0
	});
});

it('rejects empty selection and accepts a single item without changing its identity', () => {
	expect(() => getRandomItem([])).toThrow('Cannot select a random item from an empty list');
	const item = { name: 'Only hat' };
	expect(getRandomItem([item])).toBe(item);
});
```

### Registry and server-boundary coverage

- Exercise the one yesterday query with each of the six mode IDs. Verify correct service selection, string results, previous UTC dates, and missing-row selection using the right mode metadata.
- Reject invalid IDs, including storage-only `weapon_2`, before touching a repository. Do not silently fall back to another mode.
- Check that all supported modes are registered at compile time and that controller tests can substitute a registry of small `execute` fakes.
- Test distinct query cache entries for different mode arguments and fresh date evaluation after UTC rollover. Never cache a date in a registered singleton.
- Check that each registered service can be tested directly with its minimal repository fake, without importing the production registry.
- Audit imports so server use cases, helpers, registries, schemas, and adapters use `.server.ts` or `$lib/server`. Client services import browser-safe contracts and remote stubs only.
- Use a build fixture to prove an accidental client import of a `.server.ts` service or registry fails, while the corresponding `.remote.ts` import succeeds. Remove the deliberate failing import from the normal build.

### Business coverage

- Existing daily records bypass selection; missing records preserve mode-specific metadata; yesterday uses the previous UTC day.
- Only correct accepted guesses increment community counters. Invalid/rejected guesses do not count as accepted metrics.
- Disabled/failing metrics do not break gameplay or disable `hasWon` updates.
- Weapon comparisons retain their order-sensitive behavior. Fix type declarations to match runtime values, such as numeric release years, instead of changing game data to fit an inaccurate type.
- Weapon 2 retains pool filtering, clue slices, initial index, and masking without catalog mutation.
- Map retains case-insensitive lookup, feedback, and crop-origin bounds.
- Cosmetic/Unusual retain threshold and stored-value fallback behavior.
- Warpaint retains shortlist seed, order, membership, elimination threshold, and crop fallback.

### Client coverage

- Restore real legacy snapshots, especially `weapon_2` keys and guesses without timestamps.
- Preserve streak/statistics rules and reset only the appropriate day's clues.
- Failed submissions keep input and make no progress writes.
- Accepted wins persist before animations, are counted once per accepted response, and restore without another increment.
- Duplicate input is blocked while pending or after a winning response.
- Storage failures do not masquerade as rejected guesses or trigger command retries.
- Navigation, reduced motion, day rollover, and stale responses have explicit tests.

### Real repository and remote coverage

Use the disposable PostgreSQL setup in `docs/testing.md`. Verify date matching, required columns, historical rows, Warpaint upsert concurrency, legacy duplicate-date behavior, metrics unique keys, notification versions, and log cursors. Do not mutate or clean production data for characterization.

Test remote validation, serialization, and admin authorization through SvelteKit. For service/controller unit tests, inject plain functions. For browser integration tests, use seeded disposable data and test-build-only dependency substitutions where failure injection is necessary. Keep at least one real remote round trip per mode. Do not expose test hooks via production query parameters.

The existing REST interceptors in `tests/integration/game-modes.test.ts`, `weapon.test.ts`, and `warpaint.test.ts` must migrate. Do not fabricate old JSON responses at guessed remote URLs; SvelteKit's encoding and batching differ.

### Visual and interaction checks

Retain coverage from home, game modes, settings, timer, and admin tests. Compare successful/complete states against the existing UI. For loading/error states, assert the intended improvement rather than pixel-matching the old problem.

Check direct SSR loads, client navigation, cached query revisits, keyboard selection, hint displays, sharing, dialog focus, notifications, and mobile layouts. Use local deterministic images where CDN assets would make screenshots unstable.

### Commands during implementation

After configuring the disposable integration environment:

```sh
pnpm check
pnpm test:unit
pnpm test:integration
pnpm build
pnpm lint
```

If dataset producer paths change, run from `scripts/`:

```sh
uv run --locked python -m unittest discover -s tests -v
```

The build verifies server-only imports and remote transformations that unit tests cannot fully check.

### Keeping the two plan formats aligned

Edit this Markdown file, then run the adjacent renderer. The renderer uses a pinned Markdown parser and embeds the rendered content into a standalone HTML page. It does not fetch content at read time or require the application server. Use `--check` to verify that the HTML is current.

```sh
uv run --script docs/plans/render-use-case-refactor.py
uv run --script docs/plans/render-use-case-refactor.py --check
```

## 13. Completion criteria

- Uniform operations use one validated endpoint and a use-case-specific registry; differing load/submit contracts keep typed per-mode endpoints.
- Yesterday's answer uses `getYesterdayAnswer(mode)` for all six modes, with one common service implementation and configured dependencies.
- No per-mode object owns loading, guessing, yesterday, and unrelated operations together.
- Dependency interfaces belong to their consumers and expose only the needed methods.
- Compatible modes reuse service implementations and small helpers without a plugin framework or mode-switch-heavy core.
- Mode-specific rules stay typed and easy to find within their use cases.
- Existing page routes and visual design remain, with documented loading/error/interaction improvements.
- Existing game rules, storage records, answers, statistics, settings, metrics, notification behavior, and admin access remain valid.
- Services can be unit-tested with small object-literal fakes instead of module-global mocks.
- Every server-only implementation has an enforced `.server.ts` or `$lib/server` boundary; remote stubs and browser-safe contracts remain importable by clients.
- Reusable folders/modules use `common`; answer selection consumes `getRandomItem(items)` instead of random indices.
- Remote queries/commands replace browser game REST calls, and caches/rollover do not mix days.
- Prisma schema and migration files have no changes.
- Old duplicated business implementations and temporary endpoints are removed.
- Required checks pass.

Start with the submit-Cosmetic-guess use case, then its independent load service and a binding in the common yesterday query. That proves both typed per-mode endpoints and registry-based operations before spreading them across the codebase.
