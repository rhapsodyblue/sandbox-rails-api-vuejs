# sandbox-rails-api-vuejs

Task management app with a Rails 8.1 JSON API (`api/`) and a Vue 3 single-page app (`web/`, TypeScript, Vite, Vue Router, Tailwind CSS v4), backed by PostgreSQL. It has the same features as `sandbox-rails-vuejs-inertia`, and its look follows the personal design system (Claude Design). The screens are in English and Japanese, following the browser's language. See `AGENTS.md` for how the code is organized.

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

Add the sample tasks (safe to run more than once):

```sh
docker compose run --rm api bin/rails db:seed
```

PostgreSQL is published on host port 5442 (user `user`, password `password`).

The `api` service installs gems and prepares the database on start; the `web` service installs packages. After editing the `Gemfile`, or to add a package:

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

## Code quality

API: RuboCop, Brakeman, bundler-audit, and all of them with RSpec (`bin/ci`):

```sh
docker compose run --rm --no-deps api bin/rubocop -a
docker compose run --rm --no-deps api bin/brakeman --no-pager
docker compose run --rm --entrypoint bin/ci test
```

SPA: ESLint, Prettier, type checking (`vue-tsc`), and the production build:

```sh
docker compose run --rm --no-deps web pnpm lint
docker compose run --rm --no-deps web pnpm format
docker compose run --rm --no-deps web pnpm type-check
docker compose run --rm --no-deps web pnpm build
```

## API contract

`openapi/openapi.yaml` is the API contract. The request specs check every response against it (committee-rails). After changing it, regenerate the SPA's types:

```sh
docker compose run --rm --no-deps web pnpm generate:api
```
