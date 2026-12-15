# Agent guidance

## Documentation maintenance

- Keep `README.md` (how to run things) and this file (how the code is organized and why) in sync with the code. Update them in the same change that makes them stale.

## Project overview

The task management app of the other sandboxes, split into a **Rails API** (`api/`, JSON only) and a **Vue SPA** (`web/`). It ports `sandbox-rails-vuejs-inertia` (Rails 8.1 + Inertia + Vue 3) to an API + SPA architecture:

- API contract (`openapi/openapi.yaml`): copied from `sandbox-go-nuxtjs`, whose task endpoints follow `sandbox-bun-hono-react-router` without authentication.
- Screens, components, and texts: from `sandbox-rails-vuejs-inertia` (`app/frontend/`).
- Look: the personal design systems in Claude Design ([共通](https://claude.ai/artifact/Do4Ex42fzCgkxtYWFwXfzU), [Webアプリ](https://claude.ai/artifact/VGKtkcfHdbUPBMdW4Qfseu), [Task Manager](https://claude.ai/artifact/SqHBTffvUSYJXK1RA2jeU1)), not the purple theme of the other web sandboxes. `sandbox-kmp-ktor-swift-remix`'s web app follows the same systems and is the reference implementation (`web/app/styles/theme.css`, `web/app/ui/`).

### Roadmap

| Phase | Content | Status |
| --- | --- | --- |
| 0 | Setup: Compose, Rails API skeleton (`/api/health`), Vue SPA shell, API contract, Swagger UI | Done |
| 1 | Task CRUD API (validation, errors, contract tests with committee-rails) | Done |
| 2 | Vue CRUD screens on the design system, English and Japanese | Done |
| 3 | Quality tools (`bin/ci`, `pnpm check`) and documentation | Done |
| 4 | Authentication with Keycloak (keycloak-js in the SPA, JWT verification in Rails) and per-user authorization | |

Out of scope: E2E tests, JSON logs, pre-commit hooks, Dev Container, production Dockerfile and deployment, GitHub Actions.

## Runtime and dependencies

- Everything runs in Docker Compose; the host needs no Ruby or Node.js.
- `api/`: Ruby 4.0 (`api/.ruby-version`), Rails 8.1 in API mode (`rails new --api`, without Action Mailer, Mailbox, Text, Cable, Active Storage, Solid, Kamal, Docker, CI). Development gems: RSpec, FactoryBot, RuboCop (omakase), Brakeman, bundler-audit. Gems live in the `bundle` volume.
  - `api/Dockerfile.dev` is the only image (development and test). There is no production Dockerfile.
  - The application module is `SandboxRailsApiVuejs`, not `Api` (`rails new api` would name it `Api` and clash with the `Api::` controllers).
- `web/`: Node.js 26 and pnpm 12 (`web/Dockerfile.dev`; keep the pnpm version in sync with `packageManager` in `web/package.json`). Scaffolded with `create-vue` (TypeScript, Vue Router, Vitest, ESLint, Prettier), without oxlint and Vue DevTools. Added: Tailwind CSS v4 (`@tailwindcss/vite`), `@lucide/vue`, `openapi-fetch`, `openapi-typescript`, `prettier-plugin-tailwindcss`. `node_modules` and the pnpm store live in volumes.
  - `web/pnpm-workspace.yaml` lets `openapi-typescript` (peer `typescript ^5`) run with TypeScript 6, and overrides `glob` and `minimatch` (under `@vue/test-utils` > `js-beautify`, dev only) with patched versions so `pnpm audit` passes, as in `sandbox-rails-vuejs-inertia`. Remove each when the dependency updates.

## Compose services and ports

| Service | Host | Container | Notes |
| --- | --- | --- | --- |
| `web` | 3013 | 3013 | Vite dev server. Proxies `/api` to `api:3000` |
| `api` | 3014 | 3000 | Puma. Runs `bin/setup --skip-server` (gems, `db:prepare`) before the server |
| `postgres` | 5442 | 5432 | PostgreSQL 17, user `user` / `password` |
| `openapi` | 8086 | 8080 | Swagger UI for `openapi/openapi.yaml`; proxies `/api/` to the API |
| `test` | | | Profile `test`. RSpec against the test database (`bin/docker-test-entrypoint`) |

Ports were chosen to avoid the other sandboxes (web 3000–3012, Postgres 5432–5441, Swagger 8081–8085, Keycloak 8080 / 8180).

- The browser talks to the API only through the Vite proxy (same origin), so the API has no CORS configuration (the generated `cors.rb` initializer was removed).
- The proxy keeps the browser's `Host` header (`changeOrigin: false`): Rails' host authorization allows `localhost` in development but would block `api:3000`. Swagger UI's nginx sends `Host: localhost` for the same reason.
- `openapi/` is mounted as a directory: a single-file bind mount keeps pointing at the old file after an editor replaces `openapi.yaml`.

## API (`api/`)

- Every route lives under `scope "/api", module: "api"` in `config/routes.rb`, with controllers in `app/controllers/api/`. The generated `/up` health check was replaced by `GET /api/health` (`Api::HealthController`, `{"status":"ok"}`, no database access).
- `config/database.yml` reads `DB_HOST`, `DB_PORT`, `DB_USERNAME`, and `DB_PASSWORD` (set by Compose). Databases: `sandbox_rails_api_vuejs_development` and `sandbox_rails_api_vuejs_test`.
- Generators use UUID primary keys and RSpec (`config/application.rb`).
- The task endpoints behave like `sandbox-go-nuxtjs`'s (same messages, same order of checks), so its handler tests were ported to `spec/requests/tasks_spec.rb`:
  - `Task` (`app/models/task.rb`) holds the field rules: the title is trimmed (Unicode whitespace too), required, and at most 200 characters; the description at most 2000. Status and priority are enums stored as the contract's upper-case strings (`TODO`, `MEDIUM`, ...). Validation messages are whole sentences in `config/locales/en.yml`, and the API returns `error.message`. CHECK constraints in the migration back the rules up.
  - `Tasks::Params` (`app/models/tasks/params.rb`) reads the raw JSON body, because `params` cannot tell an absent key from `null` or a string from a number: malformed JSON, a non-object body, wrong types, and status values are checked there; keys outside the contract are ignored. `wrap_parameters` is off.
  - `Api::TasksController` merges the type issues and the model's issues into one 400 in the contract's field order. Updates validate the body before looking up the task, so an invalid body is 400 even for an unknown ID. An ID that is not a UUID is a 404 without a query.
  - `TaskSerializer` is the only place that builds task JSON (camelCase keys, UTC timestamps with milliseconds).
  - `ApplicationController` turns failures into the contract's JSON errors: 400 for malformed JSON, 413 above 1 MiB (`request_body`), and a generic 500 that never includes the exception's message. Unknown routes and methods (PATCH, for example) reach `route_not_found` (404 "Not Found"). `config.exceptions_app` keeps errors outside the controllers JSON too, and `config.action_dispatch.default_headers` sets the same security headers as the other API sandboxes.
- `db/seeds.rb` adds the three sample tasks of the other sandboxes (skipped when a title exists).
- Tests: RSpec (`spec/`), FactoryBot (`spec/factories/`), support files in `spec/support/` (all loaded by `rails_helper.rb`), spec types inferred from the directory. Request specs go in `spec/requests/`; they send raw JSON (`post_json` / `put_json` in `spec/support/json_requests.rb`) and check the contract with committee-rails (`spec/support/committee.rb`): `assert_schema_conform(status)` for valid requests, `assert_response_schema_confirm(status)` when the request breaks the contract on purpose.
- `config/ci.rb` (`bin/ci`): setup, RuboCop, bundler-audit, Brakeman, RSpec. Run it in the `test` service so it uses the test database.

## SPA (`web/`)

- `src/main.ts` picks the language, then mounts `App.vue` with the router (`src/router.ts`). `App.vue` wraps every page in `layouts/AppLayout.vue`, except routes with `meta.bare` (the unknown-URL page), and keys task pages by path so another task id remounts them.
- Routes: `/` (`pages/TasksIndex.vue`), `/tasks/new`, `/tasks/:id`, `/tasks/:id/edit` (the id arrives as a prop), and a catch-all `pages/NotFound.vue`. Pages load their data with `useAsyncData` (`lib/async.ts`) and show a skeleton (`LoadingSkeleton`), the data, or an error with Retry; a 404 from the API shows `TaskNotFound` inside the layout.
- Screens, components, and behavior are ported from `sandbox-go-nuxtjs` (itself from `sandbox-rails-vuejs-inertia`); the look and the class sets from `sandbox-kmp-ktor-swift-remix`'s web app, which follows the design system: `lib/ui.ts` is a copy of its `ui/classes.ts` (`button(variant, size)`, `field()`, `card()`; Tailwind scans it, so every class is a full literal).
- `lib/api.ts`: the `openapi-fetch` client, the task calls, `ApiError` (status, English message, validation issues), and `errorMessageOf` (the message for a failed request). `lib/task.ts`: status labels and the client-side validation, with the API's rules and messages (the API validates again). The forms show issues from either on their fields.
- Deleting asks with `requestConfirm()` (`lib/confirm.ts`), which `components/ui/ConfirmDialog.vue` (a `<dialog>`, mounted once in the layout) answers.
- `<title>` is "page name · Task Manager" (Task Manager design system); the list's is the app name alone, like the kmp web app. Each page calls `usePageTitle()` (`lib/title.ts`), since some titles depend on the loaded task.
- `layouts/AppLayout.vue` is the design system's AppShell: a 256px sidebar from 768px up, a top bar below. Tasks is the only section, so its nav link is `aria-current="page"` (filled with `sidebar-accent`) on every page in the layout.
- `components/layout/AppMark.vue`: the app mark (brand gradient, Lucide `Mountain` with stroke width 3); 28px in the sidebar, 44px with `large`.
- `src/styles/theme.css` holds the design system's tokens, copied from `sandbox-kmp-ktor-swift-remix` (`web/app/styles/theme.css`); `src/styles/app.css` is the Tailwind entry point. Dark mode follows `prefers-color-scheme` (no toggle). When the design system changes, update the values from its "導入" section and keep them in step with the kmp copy.
- `public/favicon.svg` / `favicon.png` are the Task Manager favicon (copied from the kmp app).
- `src/types/api.d.ts` is generated from `openapi/openapi.yaml` by `pnpm generate:api` (do not edit it; Prettier and ESLint ignore it).
- Tests are Vitest (jsdom) files named `*.test.ts` next to the code they test. `src/testing.ts` mounts the app's routes at a path (`mountAt`); page tests mock `@/lib/api`. jsdom lacks `showModal()`, so the dialog test stubs it.
- Fonts are the OS's (`system-ui, sans-serif`); do not add font packages.
- `src/styles/contrast.test.ts` computes the WCAG contrast of the text colors in `theme.css` (hex and `oklch()`) on the surfaces they sit on, in light and dark mode: 4.5:1 for text, 3:1 for the required mark. The primary button's white text is checked against the design system's own figures (4.46:1 at the gradient's light end). Add a pair when a screen puts a token's text on a new surface. It runs in Node, not jsdom: Vitest empties CSS imported with `?raw`.

### Languages

- English (the development language) and Japanese, as in the kmp web app. `i18n/locale.ts` picks the first of `navigator.languages` that is Japanese or English (English otherwise) at startup and sets `<html lang>`; there is no switcher. Tests call `setLocale()`.
- `i18n/messages.ts` is the kmp app's table (Japanese keyed by the English text; its words follow the iOS app) plus this app's own texts (loading, the delete failure). A key missing from the table fails the type check. Every text in components goes through `t(key, values)`, or `tParts(key)` when markup wraps the value ("Status: To do"); English from the API and `lib/` (validation, status labels, error messages) goes through `translateMessage()`, which leaves unknown messages in English. The API stays English.
- Keys with a note, such as "Edit task (button)", give one English text another Japanese word (編集 for the button, タスクを編集 for the heading), following the design system's wording: Japanese buttons are the verb alone, headings name the object.
- When adding a text, add its Japanese in the same change, using the kmp table's (iOS app's) word when it has one.

## Quality checks

- API: `bin/ci` (`config/ci.rb`): setup, RuboCop (omakase), bundler-audit, Brakeman, RSpec. Run it in the `test` service.
- SPA: `pnpm check`: ESLint, the Prettier check, `vue-tsc`, Vitest, `check:api` (regenerates the API types into `node_modules/.cache` and diffs them with `src/types/api.d.ts`), `pnpm audit`, and `vite build`.
- Both must pass before a commit. There is no CI service and no pre-commit hook (out of scope).

## API contract

- `openapi/openapi.yaml` (OpenAPI 3.0.3) is the source of truth for both sides. After changing it, run `pnpm generate:api` in `web` and commit the generated file.
- One change from the go-nuxtjs copy: the 400 response is `anyOf` ValidationError / Error, not `oneOf`. A validation error also matches `Error`, so strict validators (committee) reject it under `oneOf`.
