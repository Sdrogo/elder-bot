# elder-bot

Discord bot, web panel and OBS overlay for the Vampire: The Masquerade 6e Alpha 2.0
playtest. One TypeScript codebase on Node.js 22, SQLite, deployed by hand on one VPS.

## Read first, in order (main session)

1. `context/ai-workflow-rules.md` — how to work: scoping, protected files, docs in sync.
2. `context/studio-workflow.md` — the roles, labels and handoffs; read your role's file
   in `.claude/agents/` when you act as one.
3. `context/project-overview.md` — what the product is and for whom.
4. `context/requirements.md` — the spec and its IDs (protected).
5. `context/architecture.md` — boundaries, storage, auth, **invariants**.
6. `context/code-standards.md` — conventions, tests, branches.
7. `context/ui-context.md` and `context/i18n-glossary.md` — when the change shows on
   screen.
8. `context/progress-tracker.md` — what is done and what is open.

When a skill or a habit disagrees with a `context/` file, the `context/` file wins.

A role agent reads instead the files its own `.claude/agents/` file lists, not all of
these.

## Commands

```bash
npm ci
npm run typecheck        # bot and overlay
npm run lint
npm run format:check     # npm run format to fix
npm test
npm run build
npm run dev:panel        # panel + OBS pages, in memory, fake Discord login (no .env)
```

`npm run dev` and `deploy-commands` need the product owner's `.env` with a real bot
token: agents don't run them.

## Never

- Read, write or commit `.env`, `secret.key`, `data/` or `symbols/*.png`.
- Merge, push to `main` or deploy: the product owner does.
- Change `context/requirements.md` without the product owner's approval of the exact
  change.
