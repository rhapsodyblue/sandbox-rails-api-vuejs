# CLAUDE.md

@AGENTS.md

## Claude Code specific notes

- Run commands through Docker Compose, never with a host Ruby or Node.js:
  - Rails: `docker compose run --rm --no-deps api <command>` (e.g. `bin/rubocop -a`, `bin/brakeman --no-pager`, `bundle add ...`). Commands that need the development database (`bin/rails db:migrate`) run without `--no-deps`.
  - RSpec: `docker compose run --rm test [rspec args]`; the whole API check: `docker compose run --rm --entrypoint bin/ci test`.
  - SPA: `docker compose run --rm --no-deps web <command>` (e.g. `pnpm check`, `pnpm format`, `pnpm lint:fix`, `pnpm test:run`, `pnpm generate:api`, `pnpm add ...`).
- After Ruby changes, run `bin/rubocop -a`, then `bin/ci` in the `test` service.
- After SPA changes, run `pnpm format`, then `pnpm check`, and check the screens in the browser (http://localhost:3013) in light and dark mode, in Japanese (the browser pane's language) and English.
- Merge a phase branch into `main` without rewriting the working tree: commit on the branch, then `git fetch . <branch>:main` (fast-forward only) and `git switch main`. `git switch main` before the merge puts the old files back and then the new ones, and the containers' file watching can miss that: Vite keeps serving the old modules and Swagger UI loses `openapi/`. If that happens anyway, restart them (`docker compose restart web`, `docker compose up -d --force-recreate openapi`).
- Shared Claude Code settings live in `.claude/settings.json`; personal overrides go in `.claude/settings.local.json` (git-ignored).
