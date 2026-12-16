# sandbox-rails-api-vuejs

Task management app with a Rails 8.1 JSON API (`api/`) and a Vue 3 single-page app (`web/`, TypeScript, Vite, Vue Router, Tailwind CSS v4), backed by PostgreSQL. It has the same features as `sandbox-rails-vuejs-inertia`, with sign-in through Keycloak: each user sees their own tasks, and admins see everyone's. Its look follows the personal design system (Claude Design). The screens are in English and Japanese, following the browser's language, in a light or dark theme chosen in the sidebar (System, Light, or Dark). See `AGENTS.md` for how the code is organized.

## Requirements

- Docker Desktop (or another Docker Compose-compatible engine)

Ruby and Node.js are not needed on the host. Gems, `node_modules`, and the pnpm store live in Docker volumes.

## Getting started

```sh
docker compose up
```

| URL | What |
| --- | --- |
| <http://localhost:3013> | The app (Vite dev server; `/api` is proxied to the API) |
| <http://localhost:3014/api/health> | The Rails API directly |
| <http://localhost:8086> | Swagger UI for `openapi/openapi.yaml` |
| <http://localhost:8181> | Keycloak (admin console: `admin` / `admin`) |

PostgreSQL is published on host port 5442 (user `user`, password `password`).

## Signing in

The app signs in with Keycloak (realm `task-app`, imported from `keycloak/realm-export.json` on start). Test users, password = username:

| User | Password |
| --- | --- |
| `alice` | `alice` |
| `bob` | `bob` |

Users get an account in the API's database on their first sign-in, as regular users who see only their own tasks. To make one an admin (sees, changes, and deletes every task), after they have signed in once:

```sh
docker compose run --rm api bin/rails "users:grant_admin[alice]"
docker compose run --rm api bin/rails "users:revoke_admin[alice]"
```

To try the API in Swagger UI, get a token from the app (signed in, run `copy(await (await import('/src/lib/auth.ts')).authClient.getAccessToken())` in the browser's console) and paste it under **Authorize**. Tokens last 5 minutes.

The realm is imported only when Keycloak's data is empty. After changing `realm-export.json`, recreate the container (`docker compose up -d --force-recreate keycloak`; Keycloak keeps its data in the container only). The test users have fixed IDs in the file, so they keep their tasks across recreations. The sign-in page's theme is `keycloak/themes/task-app` (theme caching is off: reload to see CSS changes; restart Keycloak after changing the messages).

To stop everything: `docker compose down` (keeps the database and the installed gems and packages, which live in volumes).

## Database

The `api` service runs `bin/setup` on start, which installs gems and creates and migrates the development database (`db:prepare`). After adding a migration:

```sh
docker compose run --rm api bin/rails db:migrate
```

Tasks belong to a user, so the sample tasks are added for one (after they have signed in once; titles they already have are skipped):

```sh
docker compose run --rm api bin/rails "tasks:seed[alice]"
```

The test database (`sandbox_rails_api_vuejs_test`) is prepared by the `test` service on each run.

## Dependencies

The `web` service installs packages on start. After editing the `Gemfile`, or to add a package:

```sh
docker compose run --rm --no-deps api bundle install
docker compose restart api
docker compose run --rm --no-deps web pnpm add <package>
```

## Testing

Run the API specs (RSpec against the test database):

```sh
docker compose run --rm test
```

Arguments are passed to `rspec`:

```sh
docker compose run --rm test spec/requests/tasks_spec.rb
```

Run the SPA's component tests (Vitest):

```sh
docker compose run --rm --no-deps web pnpm test:run
```

To see the screens in the other language, change the browser's preferred language (Japanese or English) and reload.

To switch the theme, open the account menu (your name at the bottom of the sidebar, or your initial at the top right on a narrow screen) and choose System / Light / Dark. The choice is saved in the browser (`localStorage`); System follows the OS. Keycloak's sign-in page always follows the OS setting.

On a screen 768px or wider, the button at the top right of the sidebar (or Ctrl+B, ⌘B on a Mac) hides the sidebar, and the button that then shows at the top left brings it back. Drag the sidebar's right edge to make it 200–400px wide (double-click the edge for the default 256px; with the keyboard, Tab to the edge and use ← → / Home / End). Both are saved in the browser too.

## Code quality

Run everything before committing. API: RuboCop, bundler-audit, Brakeman, and RSpec (`bin/ci`, in the `test` service so the specs use the test database):

```sh
docker compose run --rm --entrypoint bin/ci test
```

SPA: ESLint, the Prettier check, type checking (`vue-tsc`), Vitest, the generated API types against the contract, `pnpm audit`, and the production build (`pnpm check`):

```sh
docker compose run --rm --no-deps web pnpm check
```

To fix style issues:

```sh
docker compose run --rm --no-deps api bin/rubocop -a
docker compose run --rm --no-deps web pnpm lint:fix
docker compose run --rm --no-deps web pnpm format
```

## API contract

`openapi/openapi.yaml` is the API contract. The request specs check every response against it (committee-rails). After changing it, regenerate the SPA's types and commit them (`pnpm check` fails while they differ from the contract):

```sh
docker compose run --rm --no-deps web pnpm generate:api
```
