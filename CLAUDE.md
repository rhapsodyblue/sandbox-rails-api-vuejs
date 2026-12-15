# CLAUDE.md

@AGENTS.md

## Claude Code specific notes

- Run commands through Docker Compose, never with a host Ruby or Node.js:
  - Rails: `docker compose run --rm --no-deps api <command>` (e.g. `bin/rubocop -a`, `bin/brakeman --no-pager`, `bundle add ...`). Commands that need the development database (`bin/rails db:migrate`) run without `--no-deps`.
  - RSpec: `docker compose run --rm test [rspec args]`; the whole API check: `docker compose run --rm --entrypoint bin/ci test`.
  - SPA: `docker compose run --rm --no-deps web <command>` (e.g. `pnpm lint`, `pnpm format`, `pnpm type-check`, `pnpm test:run`, `pnpm generate:api`, `pnpm add ...`).
- After Ruby changes, run `bin/rubocop -a`, `bin/brakeman --no-pager`, and the relevant specs.
- After SPA changes, run `pnpm format`, `pnpm lint`, `pnpm type-check`, and `pnpm test:run`, and check the screens in the browser (http://localhost:3013) in light and dark mode.
- Shared Claude Code settings live in `.claude/settings.json`; personal overrides go in `.claude/settings.local.json` (git-ignored).
