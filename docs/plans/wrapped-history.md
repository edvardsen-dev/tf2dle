# Wrapped history

Status: implemented. The history log and the yearly Wrapped are both in; Wrapped 2027 opens by itself on December 10th 2027.

## Versions

`src/lib/features/wrapped/season.ts` picks the version by year, with no manual flag:

- 2026: the original Wrapped (`wrapped.ts`, `LegacyWrapped.svelte`), open all of December.
- 2027 on: the yearly Wrapped (`yearly.ts`, `YearlyWrapped.svelte`), open from December 10th to the end of the year (UTC).

A year with no history shows an empty state; there is no fallback to all-time stats. Once Wrapped 2026 is over, delete `wrapped.ts`, `LegacyWrapped.svelte`, their tests, the legacy branch in `season.ts`, the route and the banner.

## Snapshots

The first time a player opens a year's Wrapped (with data), the summary is saved as `wrapped_snapshot_<year>` and shown from then on, so it doesn't change while they keep playing in December. A year with no data is not saved. "Clear statistics" removes the snapshots too.

## Why

[TF2DLE Wrapped](<../../src/routes/(app)/wrapped/+page.svelte>) launched in December 2026, built only from the stats each mode already saves in local storage:

- `<prefix>_stats`: an all-time count of wins for each number of guesses.
- `<prefix>_streak`: the current streak.
- `<prefix>_guesses`, `<prefix>_last_event` and the mode extras: today only, overwritten each day.

None of these have dates, so the 2026 Wrapped covers all saved wins, not one year. It also can't name answers, count losses or show the longest streak.

To make Wrapped 2027 a real look back at 2027, each browser needs a per-day history. It only covers days played after it ships, so it should ship early in 2027.

## Storage format

Add one key per mode: `<prefix>_history`. It holds a list with one entry per daily puzzle played, oldest first:

```ts
interface HistoryEntry {
	v: 1; // format version
	day: string; // the puzzle's day, `YYYY-MM-DD` (UTC), from `game.day`
	answer: string | null; // the winning guess's name, null until won
	guesses: string[]; // guessed names in order, first guess first
	won: boolean;
	firstGuessAt: string; // ISO timestamp, from the first `result.guessedAt`
	finishedAt: string | null; // ISO timestamp of the winning guess
}
```

Size: about 6 modes × 365 days × ~200 bytes ≈ 450 KB a year. That fits in local storage, but to be safe:

- Store names only, never the full guess objects the modes keep for today.
- Cap each mode's list at 400 entries, dropping the oldest. A yearly Wrapped never needs more.

## Writing the history

`RecordGuessService` in `src/lib/features/games/record-guess/service.ts` already sees every accepted guess. Extend it rather than adding a new write path:

1. Add `history: HistoryEntry[]` to `Progress` in `src/lib/features/games/common/progress.ts`, with an empty default.
2. In `RecordGuessService.execute`, update or create the entry for `game.day`: push the guess name, set `firstGuessAt` on the first guess, and set `answer`, `won` and `finishedAt` on a correct guess. The day must be passed in, since `execute` only gets the result today.
3. In `LocalProgressRepository` (`src/lib/features/games/repositories/progress.local-storage.ts`), read and write `<prefix>_history`. Reading must not throw on a missing or broken value: fall back to `[]` so a bad history never blocks the game.
4. `RestoreProgressService` leaves history alone. It must not reset it at the day boundary the way it resets today's guesses.

A day with guesses but no win stays `won: false`. That gives losses for free, which today's stats can't show.

## Clearing

- "Clear statistics" in Settings (`ClearStatisticsService`) should also remove `<prefix>_history`. Players expect it to wipe everything.
- Consider an "Export / import my stats" option in Settings: a JSON download of all `<prefix>_*` keys. History is device-only, so this is the only way to move it to a new browser.

## Wrapped 2027 slides

With history, `buildWrapped` in `src/lib/features/wrapped/wrapped.ts` can take a year and filter entries by `day`. The current slides switch to that year's data, and these become possible:

- Days played, wins, losses and win rate for the year.
- Total guesses, including unfinished days.
- Longest streak of the year, per mode and across modes.
- Busiest month and weekday, early bird or night owl (from `firstGuessAt`).
- "Nemesis": the answer that took the most guesses.
- "Comfort pick": the name guessed most often, right or wrong.
- First-try wins, listed by answer.
- Perfect days: days where every mode was won.
- A month-by-month calendar heat map.

Keep the current all-time slides as a fallback for players whose history doesn't cover the year (for example, anyone who first played on the new version in December).

## Tests

- `RecordGuessService`: a first guess creates an entry, later guesses add to it, a win fills `answer`, `won` and `finishedAt`, and guesses after a win change nothing.
- `LocalProgressRepository`: round-trips history, falls back to `[]` on bad JSON, applies the 400-entry cap.
- `RestoreProgressService`: history survives the day boundary.
- `ClearStatisticsService`: removes history.
- `buildWrapped`: filters by year, and handles an empty or partial year.

## Timeline

1. Early 2027: ship the history log (steps above) with no visible change.
2. Autumn 2027: build the new slides against real local history.
3. December 2027: Wrapped 2027 goes live. The banner on the home page already turns on each December.
