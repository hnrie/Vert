# Testing Vert

Use Node 22 and install the locked dependencies with `npm ci`. Install Chromium once with `npx playwright install chromium` (on a fresh Linux CI runner, add `--with-deps`).

- `node --test tests/native/launcher.test.mjs` runs the native launcher checks without building a platform binary.
- `npm test` runs ESLint, builds the production app, then runs Playwright.
- `npm run build && npm run test:e2e` runs the production browser and route tests without linting.
- After building, run a focused spec with e.g. `npm run test:e2e -- tests/e2e/player-error.spec.ts`. Rebuild after changing application code.

To use a compatible system Chromium instead of the downloaded binary, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable. CI uses Playwright’s matching browser by default.

Playwright starts the production server at `http://127.0.0.1:3100`. Each run starts its own fresh server, never an unrelated process listening on that port. If it is already in use, set `VERT_E2E_PORT` to a free port. Browser traces are retained for failures in `test-results/`.

## Test boundaries

Browser specs import `test` from `tests/fixtures/browser.ts`. The fixture blocks third-party browser requests, including player iframes, and returns a local 503 for unmocked provider routes and image optimizations. Stub app routes such as `/api/tmdb` in the spec before navigation; when testing a generated image URL, stub its optimizer response too so the server does not fetch the remote file. Player tests assert local UI behavior, not the availability of external media.

API contract tests use the local server or call route handlers with a stubbed upstream. No live provider credentials are required. The test server clears the Redis credentials, so its sync API contract test uses only in-memory storage.
