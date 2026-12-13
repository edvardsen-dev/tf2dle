# Testing

## Unit tests

```sh
pnpm test:unit
pnpm test:unit:watch
```

## Integration tests

Install Playwright browsers with `pnpm exec playwright install`.

Start the disposable test database:

```sh
docker run --detach --rm --name tf2dle-test-postgres \
  -p 127.0.0.1:55432:5432 \
  -e POSTGRES_USER=tf2dle_test -e POSTGRES_PASSWORD=tf2dle_test \
  -e POSTGRES_DB=tf2dle_migration_test postgres:14-alpine
docker exec tf2dle-test-postgres pg_isready -U tf2dle_test -d tf2dle_migration_test
```

Once it accepts connections, set the test environment and run:

```sh
export DOTENV_CONFIG_PATH=/dev/null
export DATABASE_URL=postgresql://tf2dle_test:tf2dle_test@127.0.0.1:55432/tf2dle_migration_test
export ADMIN_PASSWORD=migration-test-password
export CRON_SECRET=migration-test-secret
export PUBLIC_CDN_URL=
export PUBLIC_APP_VERSION=test
pnpm db:client
pnpm db:migrate
pnpm test:integration
```

Tests build and start the production server on port 4173. The database guard requires the test user and database on loopback, with port 55432 locally or 5432 in CI.

`tests/integration/helpers.ts` repeats that guard before creating a Prisma client. Its `db` fixture resets today's and yesterday's daily rows for all six modes and their game metrics before each consuming test. It seeds known catalog answers, community counts, and required historical metadata. Seed timestamps deliberately include a time of day to check PostgreSQL `@db.Date` matching. Admin pagination tests replace the disposable database's logs with 65 entries. Run with the configured single worker because these fixtures share tables. The database is disposable; seeded rows remain until the next reset or container removal.

Game tests navigate through the real pages and invoke SvelteKit-generated remote stubs. Successful loads, guesses, yesterday answers, log pages, and database assertions use real server responses. Helpers identify the framework's `/_app/remote/` request prefix without constructing function IDs, query arguments, or encoded payloads. The old game and admin-log REST routes are no longer test transports.

Failure tests abort outgoing remote requests before server execution, then retry against the real server. Pending tests hold a real command before sending it and pause the browser's presentation clock. They check duplicate input blocking, unchanged pending progress, and synchronous win persistence before the victory timer advances. Validation tests forward the actual generated command URL and headers with the argument omitted, then deliver SvelteKit's real 400 response back to the UI. They assert unchanged browser progress, community wins, and metrics. They do not fabricate remote response envelopes. Warpaint image tests alone substitute local PNGs to avoid CDN-dependent screenshots.

Coverage includes all six modes, direct loads and client navigation, completed-state revisits, keyboard selection, transport and validation rejection, retry, sparse legacy statistics, Weapon 2 guesses without timestamps, historical-day restoration, community counters, disabled metrics, duplicate legacy daily rows, concurrent Warpaint initialization, hint progression, reduced motion, mobile scrolling, and authenticated log cursors with retry.

### Remaining verification requiring coordination

Changing only the browser clock does not advance the server's daily puzzle. Historical snapshots test restoration across days, but do not prove a live server rollover or rejection of an in-flight previous-day response. Deterministic live rollover and server-side repository/metrics failures need an app-owner-provided test-build-only dependency substitution. A suitable seam would inject the service clock and failing repository/metrics functions at composition time, gated by the test build. It must be absent from production builds and must not accept production query parameters. Keep PostgreSQL and SvelteKit remote serialization real when using it. No application injection hook is added by these tests.

The browser suite must pass a production build before it can execute. During the refactor, unresolved application imports or remote transformations can stop it before database/browser fixtures run. `--list` checks discovery only; it does not verify remote roundtrips.

```sh
pnpm test:integration settings.test.ts # One file
pnpm test:integration -g "name"        # Matching test names
pnpm test:integration --trace on       # Capture traces
pnpm test                             # Unit and integration tests
```

Stop the disposable database when finished:

```sh
docker stop tf2dle-test-postgres
```

## Python tests

Run from `scripts/`:

```sh
uv run --locked python -m unittest discover -s tests -v
```
