---
name: permission-audit
description: Check a diff of elder-bot path by path against its permission rules (P-01…P-10 in context/requirements.md) and the invariants in context/architecture.md - who may change a character or a Chronicle, what the OBS pages and their keys reveal, CSRF and Origin on panel changes, secrets. Use on your own diff before a PR, or as a security reviewer.
---

# Permission audit

Goal: for every path the diff adds or changes, show who can reach it and that
they are allowed to. The rules are in `context/requirements.md` → Permission
rules; the invariants in `context/architecture.md`. Report a path you can't
trace as "not verified", never as fine.

## 1. List the paths

From the diff (`git diff origin/main...HEAD`), list every:

- **Discord entry**: a new or changed `/elder` subcommand
  (`src/commands/`), button, select or modal handler (`src/interactions/`,
  custom ids in `src/ui/customId.ts`).
- **Panel route**: a `method === ... && path ...` branch in
  `src/web/server.ts`, and which of these it is: public, session-only, or a
  change (POST/PUT/DELETE).
- **OBS route**: anything under `/overlay/*` or `/api/overlay*`, and any field
  added to `overlayView()` or the stream.
- **Stored secret**: a new token, key or credential, and how it is stored.

## 2. For each path, answer

| Question                                                                                                            | Where to look                      |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Who is the actor? (Discord user, panel session, view key, Stream Deck key)                                          | the handler's first lines          |
| Which rule applies? (P-01 character, P-02 Chronicle, P-03 Storyteller-only actions, ...)                            | `requirements.md`                  |
| Is the check **before** any change or any data in the response?                                                     | Invariant 1                        |
| Does it use the same rule as Discord? (`canEditCharacter`, `runsChronicle`, `isStoryteller` in `src/auth/`)         | compare with the panel's own check |
| A button: does it re-check the clicker, not trust who could see it?                                                 | the interaction handler            |
| A panel change: `trustedChange(req, me)` (CSRF + Origin) and a body size limit?                                     | Invariant 4                        |
| An OBS field: is it on the scene? Is it public-safe? Webcam ids only with `access.cams`?                            | Invariant 3, P-06                  |
| A Stream Deck call: key from a header, Origin refused, scoped to `chroniclesRunBy(userId)`?                         | P-07                               |
| A secret: hashed if only checked, encrypted if reused, never logged or sent out?                                    | Invariant 2, P-08                  |
| An id from the client (character, Chronicle, slug): looked up **within** what the actor owns or runs, not globally? | the query                          |

## 3. Try it

For each risky path, write (or find) a test in `tests/panel.test.ts` style that
plays the wrong actor: another user's session, a player on the Storyteller's
route, a no-cams key reading webcam ids, an old key after renewing, a request
without CSRF or with another Origin. Expect 401/403/404 (and no change in the
store). A missing refusal test is a finding.

## 4. Report

One line per path: actor, rule, where the check is (file:line), result
(sound / finding / not verified). Findings first, with how to exploit and the
fix.
