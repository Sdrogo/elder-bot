# AI Workflow Rules

## Approach

Build elder-bot in small steps against the specs in `context/`: what to build
(`project-overview.md`, `requirements.md`), how (`architecture.md`, `code-standards.md`,
`ui-context.md`, `i18n-glossary.md`) and where things stand (`progress-tracker.md`).
Implement against them; don't infer or invent game rules, permissions or what the stream
shows. `requirements.md` is the source of truth for every `D-`, `FR-`, `P-`, `I-`,
`NFR-` and `OQ-` ID used elsewhere.

Who does what, and how a ticket moves from request to merge, is in
`studio-workflow.md`. The rules below apply to every role.

## Scoping

- One ticket at a time, on its own branch.
- Small, verifiable steps over large speculative ones.
- Split a step that mixes concerns, so each diff maps to one: a game rule change
  (`src/game/`) and a panel redesign are two steps; a new storage table and a new OBS
  look are two steps.
- Keep a vertical slice whole when splitting would leave it unusable (a new Discord
  button and the rule it calls), and say so in the PR.
- If a change can't be checked end to end quickly (tests, `npm run dev:panel`, a Discord
  try on the test server), the scope is too broad: split it.

## Missing or unclear requirements

- Don't invent behaviour. This matters most for **permissions** (P-01…P-10), **what OBS
  shows** (it's public, Invariant 3) and **game rules** (D-01): a wrong guess there is a
  security bug or a rules bug.
- A game rule comes with its source: the Player Packet or Storyteller Packet page.
  Without one, ask.
- An unclear requirement: comment on the issue under `## Question` with the
  `blocked:question` label and stop that part. Gather the questions before the code,
  all in one comment; a later doubt outside permissions, OBS, keys and game rules is
  decided and noted in the PR (`studio-workflow.md`, "Questions before the code"). A gap in the spec: add it to
  `progress-tracker.md` → Open questions.

## Protected files

Change only when the product owner asks for it:

- `context/requirements.md` — the agreed spec; propose an addition to Open questions
  instead.
- `.env`, `.env.*`, `secret.key`, anything in `data/` — never read, copy or commit.
- `symbols/*.png` — Paradox IP, never in git.
- `package-lock.json` — changed only through `npm install`/`npm update`, never by hand.
- `node_modules/` and other third-party code.
- `.github/workflows/` — a change there is its own ticket, reviewed by the Security
  reviewer.

## Keeping docs in sync

Every file in `context/` is in **English**. Italian appears only as product text (the
panel's `TEXT`, `src/i18n/it.ts`, the README).

When the code changes, update in the same PR:

- Boundaries, storage, auth, environments, invariants → `architecture.md`
- Conventions → `code-standards.md`
- Look of the panel or OBS → `ui-context.md`
- Words on screen → `i18n-glossary.md`
- Scope, a decision taken or an open question answered → `project-overview.md` and, with
  the product owner's approval, `requirements.md`
- User-visible behaviour → the README (Italian) and, for players, `docs/GUIDE.md`
- Every merged ticket → one or two lines in `progress-tracker.md`

## Before moving to the next ticket

1. It works end to end within its scope.
2. No invariant in `architecture.md` is broken.
3. `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` and
   `npm run build` pass.
4. `progress-tracker.md` and the affected context files are up to date.
