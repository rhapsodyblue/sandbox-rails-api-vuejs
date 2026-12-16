# Agent guidance

## Documentation maintenance

- Keep `README.md` (how to run things) and this file (how the code is organized and why) in sync with the code. Update them in the same change that makes them stale.

## Project overview

The task management app of the other sandboxes, split into a **Rails API** (`api/`, JSON only) and a **Vue SPA** (`web/`). It ports `sandbox-rails-vuejs-inertia` (Rails 8.1 + Inertia + Vue 3) to an API + SPA architecture:

- API contract (`openapi/openapi.yaml`): copied from `sandbox-go-nuxtjs`, whose task endpoints follow `sandbox-bun-hono-react-router`, plus that app's Keycloak authentication (bearer tokens, `GET /api/me`, 401 / 503).
- Authentication: Keycloak in the browser with keycloak-js, as in `sandbox-bun-hono-react-router`; Rails verifies the access token. Authorization: Pundit policies.
- Screens, components, and texts: from `sandbox-rails-vuejs-inertia` (`app/frontend/`).
- Look: the personal design systems in Claude Design ([共通](https://claude.ai/artifact/Do4Ex42fzCgkxtYWFwXfzU), [Webアプリ](https://claude.ai/artifact/VGKtkcfHdbUPBMdW4Qfseu), [Task Manager](https://claude.ai/artifact/SqHBTffvUSYJXK1RA2jeU1)), not the purple theme of the other web sandboxes. `sandbox-kmp-ktor-swift-remix`'s web app follows the same systems and is the reference implementation (`web/app/styles/theme.css`, `web/app/ui/`).

### Roadmap

| Phase | Content | Status |
| --- | --- | --- |
| 0 | Setup: Compose, Rails API skeleton (`/api/health`), Vue SPA shell, API contract, Swagger UI | Done |
| 1 | Task CRUD API (validation, errors, contract tests with committee-rails) | Done |
| 2 | Vue CRUD screens on the design system, English and Japanese | Done |
| 3 | Quality tools (`bin/ci`, `pnpm check`) and documentation | Done |
| 4 | Authentication with Keycloak (keycloak-js in the SPA, JWT verification in Rails) and per-user authorization (Pundit) | Done |
| 5 | Light / dark theme switch in the sidebar | Done |
| 6 | Account menu: the theme switch and Log out in a panel opened from the sidebar, like Todoist | Done |
| 7 | Sidebar: hide and show it (Todoist), drag its edge to resize it (Claude Code) | Done |

Out of scope: E2E tests, JSON logs, pre-commit hooks, Dev Container, production Dockerfile and deployment, GitHub Actions.

## Runtime and dependencies

- Everything runs in Docker Compose; the host needs no Ruby or Node.js.
- `api/`: Ruby 4.0 (`api/.ruby-version`), Rails 8.1 in API mode (`rails new --api`, without Action Mailer, Mailbox, Text, Cable, Active Storage, Solid, Kamal, Docker, CI). Gems: `jwt` (access-token verification), `pundit` (authorization). Development gems: RSpec, FactoryBot, RuboCop (omakase), Brakeman, bundler-audit. Gems live in the `bundle` volume.
  - `api/Dockerfile.dev` is the only image (development and test). There is no production Dockerfile.
  - The application module is `SandboxRailsApiVuejs`, not `Api` (`rails new api` would name it `Api` and clash with the `Api::` controllers).
- `web/`: Node.js 26 and pnpm 12 (`web/Dockerfile.dev`; keep the pnpm version in sync with `packageManager` in `web/package.json`). Scaffolded with `create-vue` (TypeScript, Vue Router, Vitest, ESLint, Prettier), without oxlint and Vue DevTools. Added: Tailwind CSS v4 (`@tailwindcss/vite`), `@lucide/vue`, `keycloak-js`, `openapi-fetch`, `openapi-typescript`, `prettier-plugin-tailwindcss`. `node_modules` and the pnpm store live in volumes.
  - `web/pnpm-workspace.yaml` lets `openapi-typescript` (peer `typescript ^5`) run with TypeScript 6, and overrides `glob` and `minimatch` (under `@vue/test-utils` > `js-beautify`, dev only) with patched versions so `pnpm audit` passes, as in `sandbox-rails-vuejs-inertia`. Remove each when the dependency updates.

## Compose services and ports

| Service | Host | Container | Notes |
| --- | --- | --- | --- |
| `web` | 3013 | 3013 | Vite dev server. Proxies `/api` to `api:3000` |
| `api` | 3014 | 3000 | Puma. Runs `bin/setup --skip-server` (gems, `db:prepare`) before the server |
| `postgres` | 5442 | 5432 | PostgreSQL 17, user `user` / `password` |
| `openapi` | 8086 | 8080 | Swagger UI for `openapi/openapi.yaml`; proxies `/api/` to the API |
| `keycloak` | 8181 | 8080 | Keycloak 26 in dev mode (`start-dev`), realm `task-app` imported from `keycloak/realm-export.json`, theme `keycloak/themes/task-app` |
| `test` | | | Profile `test`. RSpec against the test database (`bin/docker-test-entrypoint`) |

Ports were chosen to avoid the other sandboxes (web 3000–3012, Postgres 5432–5441, Swagger 8081–8085, Keycloak 8080 / 8180).

- The browser talks to the API only through the Vite proxy (same origin), so the API has no CORS configuration (the generated `cors.rb` initializer was removed).
- The proxy keeps the browser's `Host` header (`changeOrigin: false`): Rails' host authorization allows `localhost` in development but would block `api:3000`. Swagger UI's nginx sends `Host: localhost` for the same reason.
- Keycloak's `--hostname` is `http://localhost:8181`, so tokens carry that issuer whether the browser or a container asks; the API fetches the signing keys over the Compose network (`KEYCLOAK_JWKS_URL`, `keycloak:8080`). Its data lives in the container (no volume): recreating it re-imports the realm.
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
- Authentication (`app/controllers/concerns/authentication.rb`, included in `ApplicationController`): every action needs `Authorization: Bearer <access token>` unless it calls `allow_unauthenticated_access` (the health check, unknown routes). The API keeps no session and sets no cookies.
  - `AccessToken.verify` (`app/models/access_token.rb`) checks the token with the `jwt` gem: RS256 only, a key from the realm's JWKS, the issuer and audience from `config/initializers/keycloak.rb` (`config.x.keycloak`, from `KEYCLOAK_*` env, defaulting to the Compose values), `exp`/`nbf`, and a subject and `preferred_username`. The keys are cached in memory; a token with an unknown `kid` makes one refetch (key rotation), at most every 10 seconds.
  - Responses and messages follow `sandbox-bun-hono-react-router`: no token → 401 "Bearer access token required" (`WWW-Authenticate: Bearer`); a bad token → 401 "Invalid or expired access token" (`error="invalid_token"`); the keys cannot be fetched → 503 "Identity provider is temporarily unavailable".
  - `User.from_token` finds or creates the user by `(issuer, subject)` and follows a renamed username; `Current.user` holds them for the request. `GET /api/me` returns `{username, admin}`.
- Authorization (Pundit, `app/policies/`): `ApplicationPolicy` denies everything; `TaskPolicy` lets everyone list and create, and the owner or an admin show, update, and delete. Its `Scope` is the user's own tasks, or all for an admin.
  - `Api::TasksController` looks tasks up in `policy_scope(Task)` and then `authorize`s them, so others' tasks are 404 "Task not found" (never 403, which would reveal them); `Pundit::NotAuthorizedError` also maps to that 404. New tasks get `owner = Current.user`.
  - `verify_authorized` / `verify_policy_scoped` run after successful responses only: a 400 for an invalid body (checked before the lookup) has nothing to authorize.
  - Roles (`users.role`: `user` / `admin`) live in the API's database, not in Keycloak, and are read on every request: `bin/rails "users:grant_admin[name]"` / `users:revoke_admin` (`lib/tasks/users.rake`).
- `tasks.owner_id` is required. The migration that added it stops if tasks exist (they would have no owner). Sample tasks are added per user with `bin/rails "tasks:seed[name]"` (`lib/tasks/tasks.rake`, skipped when a title exists); `db/seeds.rb` adds nothing.
- Tests: RSpec (`spec/`), FactoryBot (`spec/factories/`), support files in `spec/support/` (all loaded by `rails_helper.rb`), spec types inferred from the directory. Request specs go in `spec/requests/`; they sign in with `sign_in_as(user)` (`spec/support/access_tokens.rb`: tokens signed with a test RSA key, whose JWKS replaces Keycloak's by stubbing `AccessToken::KeySet.fetch_json`), send raw JSON (`post_json` / `put_json` in `spec/support/json_requests.rb`) and check the contract with committee-rails (`spec/support/committee.rb`): `assert_schema_conform(status)` for valid requests, `assert_response_schema_confirm(status)` when the request breaks the contract on purpose.
- `config/ci.rb` (`bin/ci`): setup, RuboCop, bundler-audit, Brakeman, RSpec. Run it in the `test` service so it uses the test database.

## SPA (`web/`)

- `src/main.ts` picks the language, then mounts `App.vue` with the router (`src/router.ts`). `App.vue` renders nothing until the first navigation resolves, then wraps every page in `layouts/AppLayout.vue`, except routes with `meta.bare` (the sign-in and unknown-URL pages), and keys task pages by path so another task id remounts them.
- Authentication (ported from `sandbox-bun-hono-react-router`):
  - `lib/auth.ts`: `createAuthClient` wraps keycloak-js (public client `task-web`, authorization code flow with PKCE S256, `check-sso` on load so a reload stays signed in). The token stays in memory and is refreshed when it expires within 30 seconds. Sign-in passes the page's language (`ui_locales`) and comes back to the page; sign-out ends the Keycloak session and returns to `/sign-in`.
  - `lib/guard.ts`: the first navigation waits for Keycloak; pages without `meta.public` redirect to `/sign-in?returnTo=…` (only same-origin paths are followed back). It drops URL fragments, which keycloak-js's callback leaves. A failed refresh or a 401 to a request that carried a token raises `onSessionExpired` (`lib/session.ts`), which sends the user to `/sign-in?reason=expired`.
  - `lib/api.ts` adds the token to every request (`authMiddleware`). `pages/SignIn.vue` is the design system's SignInCard with a button to Keycloak; `components/layout/UserMenu.vue` is the account menu: "Logged in as alice (admin)" (admin from `GET /api/me`), the theme switch, and Log out.
  - Keycloak's own sign-in page uses `keycloak/themes/task-app` (on `keycloak.v2`): the same card in CSS with the theme tokens (light and dark), and the title in English and Japanese (`messages/*.properties`, Japanese as `\u` escapes).
- Routes: `/` (`pages/TasksIndex.vue`), `/tasks/new`, `/tasks/:id`, `/tasks/:id/edit` (the id arrives as a prop), `/sign-in`, and a catch-all `pages/NotFound.vue`. Pages load their data with `useAsyncData` (`lib/async.ts`) and show a skeleton (`LoadingSkeleton`), the data, or an error with Retry; a 404 from the API shows `TaskNotFound` inside the layout.
- Screens, components, and behavior are ported from `sandbox-go-nuxtjs` (itself from `sandbox-rails-vuejs-inertia`); the look and the class sets from `sandbox-kmp-ktor-swift-remix`'s web app, which follows the design system: `lib/ui.ts` is a copy of its `ui/classes.ts` (`button(variant, size)`, `field()`, `card()`; Tailwind scans it, so every class is a full literal).
- `lib/api.ts`: the `openapi-fetch` client and the API calls. `lib/errors.ts`: `ApiError` (status, English message, validation issues) and `errorMessageOf` (the message for a failed request). `lib/task.ts`: status labels and the client-side validation, with the API's rules and messages (the API validates again). The forms show issues from either on their fields.
- Task list rows (`components/tasks/TaskRow.vue`) follow the lists of the Claude and Todoist apps rather than the inertia original: the whole row opens the task (the title link's `::after` covers the `relative` row; the delete button sits above it with `z-10`), hovering fills the row with `sidebar-accent` (the sidebar's neutral hover) without recoloring the text, and the keyboard focus rings the whole row.
- Deleting asks with `requestConfirm()` (`lib/confirm.ts`), which `components/ui/ConfirmDialog.vue` (a `<dialog>`, mounted once in the layout) answers. Its look follows Todoist's delete dialog for legibility in dark mode: a bold title, the message in the text color, an outlined Cancel (`button('outline', 'lg')`, like the form's), and a solid red Delete (`button('destructiveSolid', 'lg')`), both semibold; both `lg` (36px) and at least 80px wide. A click on the backdrop cancels (the padding sits on the form, so a click whose target is the `<dialog>` itself is outside the box). The detail page's Delete (`DeleteTaskButton`) uses the same solid red. Every button shows the pointer cursor (`button()`'s base classes: Tailwind v4 resets buttons to the default cursor). Every button has a 6px radius (`rounded-sm`) and 20px side padding (16px for `sm`; the account menu's Log out keeps the nav links' 10px), roomier and squarer than the design system's 10px radius and padding. Text buttons are semibold (ghost buttons stay 500), and the action buttons of the detail page, the form, and the dialog are the same size: 36px tall (`lg`) and at least 80px wide (`min-w-20`, the design system's `action`).
- `components/layout/PageHeader.vue` (the create and edit pages) has no eyebrow: the kmp app's fixed "Task details" (タスクの詳細) repeated the title. It leaves 24px above the content, like the list page's header (the design system's value). Its message stays in `i18n/messages.ts`, shared with the kmp table.
- `components/ui/LoadingSkeleton.vue` fills its bars with `border`, the design system's Skeleton: `muted` (the kmp copy's) hardly shows on the white cards it sits in.
- `components/layout/BackLink.vue` follows the design system's link: an underline on hover, without changing its color (it stays muted gray).
- `<title>` is "page name · Task Manager" (Task Manager design system); the list's is the app name alone, like the kmp web app. Each page calls `usePageTitle()` (`lib/title.ts`), since some titles depend on the loaded task.
- `layouts/AppLayout.vue` is the design system's AppShell: a sidebar from 768px up (256px unless resized), a top bar below, with the account menu (`UserMenu`) at the bottom of the sidebar, or at the right of the top bar. Like Todoist's, it is a button (the user's initial in a light blue circle, the username, a chevron) that opens a panel (`popover`, the level 1 shadow) with "Logged in as …", the theme switch, and Log out. The panel is a disclosure (`aria-expanded`), not a `role="menu"`, because it holds a radio group: Tab moves through it. A click outside, Escape (the focus goes back to the button), and a page change close it; choosing a theme keeps it open. Its classes are `ACCOUNT_BUTTON`, `AVATAR`, and `MENU_PANEL` in `lib/ui.ts`. Tasks is the only section, so its nav link is `aria-current="page"` (filled with `sidebar-accent`) on every page in the layout.
- Sidebar toggle and width (from 768px up; the top bar has neither): `lib/sidebar.ts` keeps whether the sidebar is closed (`localStorage` `sidebar` = `collapsed`, absent when open) and its width (`sidebar-width`, 200–400px, absent at the default 256px), applied as `<html class="sidebar-collapsed">` and `--sidebar-width` on `<html>`, like the theme: `initSidebar()` in `main.ts`, the same inline script in `index.html` before the first paint (keep it in step), and other tabs followed through `storage`. `src/styles/app.css` defines the `sidebar-collapsed:` variant and `.sidebar-resizing` (set while dragging: no transitions or text selection, the resize cursor everywhere).
  - Closing hides the whole sidebar like Todoist's, not an icon rail: it slides out (200ms, none with reduced motion) and becomes `invisible`, so Tab and screen readers skip it, and an open button shows at the top left of the content. The buttons (`PanelLeftClose` beside the app name, `PanelLeftOpen`) carry `aria-expanded` / `aria-controls` and the shortcut in `title`. Ctrl+B / ⌘B toggles it (shadcn/ui's shortcut), except while typing in a field or with a dialog open. When the focus would be lost (in the closing sidebar, or on the vanishing open button), it moves to the other button. The account menu closes with the sidebar.
  - `components/layout/SidebarResizer.vue` is the right edge (8px wide over the border, `col-resize`, a 2px `ring` line on hover, focus, and drag), like Claude Code's sidebar: pointer drag with capture, one update per animation frame, saved when the drag ends; double-click resets to 256px. It is a WAI-ARIA window splitter (`role="separator"`, `aria-valuenow`): ← → by 16px, Home / End to the limits, Enter closes the sidebar. Dragging stops at the limits; it never closes the sidebar.
- `components/layout/AppMark.vue`: the app mark (brand gradient, Lucide `Mountain` with stroke width 3); 28px in the sidebar, 44px with `large`.
- `src/styles/theme.css` holds the design system's tokens, copied from `sandbox-kmp-ktor-swift-remix` (`web/app/styles/theme.css`); `src/styles/app.css` is the Tailwind entry point. The dark values sit under `:root.dark` (the design system's `.dark`), and Tailwind's `dark:` variant follows the same class (`@custom-variant`), not the media query as in the kmp copy. When the design system changes, update the values from its "導入" section and keep them in step with the kmp copy. These values started in this app and were then written back into the Webアプリ design system (2026-12-16), together with the button, dialog, row, and back-link rules above: in dark mode the text colors are brighter than 共通's grays (#f5f5f5, muted #b8b8b8) and the gray badge is lighter (#e0e0e0 on #3d3d3d), for legibility like Todoist. Later (2026-12-16, then written back into the design system the same day): the status badges got stronger fills and darker (light) / lighter (dark) text than the design system's pale ones, so they read at a glance (light: neutral #334155 on #e2e8f0, attention and positive about 5.9:1; dark: neutral #f0f0f0 on #474747, attention and positive about 7.7:1), and `StatusBadge` is 24px tall with 10px side padding (the design system said 20px and 8px). The same day 共通, iOS, and Android took these status colors too, and the danger badge was removed from every system: status is only neutral / attention / positive (named `warning` and `success` until 2026-12-16: In progress is no warning, and the names now all say a tone), and `destructive` is for errors and deleting. `sandbox-kmp-ktor-swift-remix`'s copy does not have them yet. Additions: `--destructive-solid` / `--destructive-solid-hover` (light #c94a42 / #e0574d, brighter than the design system's #b4423e / #d9534a since 2026-12-16; white text 4.6:1 / 3.7:1) (clearly lighter on hover, like Todoist, at 3:1 or more with the white text instead of 4.5:1): the Delete buttons' solid red with white text; dark mode has its own, darker red because the design system's light pink `--destructive` cannot carry white text.
- Theme switch: `lib/theme.ts` keeps the choice (`system` (default), `light`, `dark`) in `localStorage` (`theme`; `system` removes the key), toggles `<html class="dark">`, and follows the OS while the choice is System (`matchMedia` `change`) and changes made in other tabs (`storage`). `initTheme()` runs in `main.ts`. An inline script in `index.html` applies the saved choice before the first paint, so a dark choice does not flash light: keep its rules in step with `lib/theme.ts` (a production CSP, out of scope, would need its hash). `components/layout/ThemeSwitcher.vue` (the design system's ThemeSwitcher) is a radio group of three buttons in the account menu (`UserMenu`): Tab reaches the chosen one, the arrow keys move the choice; the options size to their labels so システム fits the sidebar. The sign-in and 404 pages have no switch but follow the saved choice. Keycloak's sign-in page still follows the OS (the user chose not to sync it); its dark text colors are the design system's earlier #e6e6e6 / #a3a3a3.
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
- Every endpoint except `/health` (`security: []`) needs the `bearerAuth` scheme and may answer 401 or 503.
- One change from the go-nuxtjs copy: the 400 response is `anyOf` ValidationError / Error, not `oneOf`. A validation error also matches `Error`, so strict validators (committee) reject it under `oneOf`.
