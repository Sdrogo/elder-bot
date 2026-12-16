## Ticket

Ticket #<n> — Closes #<n>

## What was built

<!-- Per acceptance criterion: AC1 ..., AC2 ... -->

## Deviations

<!-- From the ticket or the design, and why. "None" if none. -->

## Decisions taken for you

<!-- Doubts that came up while building, outside permissions, OBS, keys and game
     rules: the choice made and why. "None" if none. -->

## How to try it

<!-- npm run dev:panel steps, or what to try on the Discord test server. -->

## Checks

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`
- [ ] Storage: no new table or column / additive migration with a test on the old shape
- [ ] Commands: no change / `deploy-commands` needed after deploy
- [ ] `context/progress-tracker.md` and the affected context files updated
