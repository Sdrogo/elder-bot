# Studio Workflow

How work moves from the product owner's idea to a merged pull request. Five role
agents hand work to each other through **GitHub issues, labels and PRs**; the product
owner approves the ticket, the design and the merge.

## People and roles

| Role                    | Who                                        | Runs as                                        | Writes code         | Output                                                      |
| ----------------------- | ------------------------------------------ | ---------------------------------------------- | ------------------- | ----------------------------------------------------------- |
| **Product owner**       | The user                                   | —                                              | —                   | Decisions, approvals, merge, deploy                         |
| **Product Owner agent** | `.claude/agents/product-owner.md`          | Main session (it talks with the product owner) | No                  | Issue with acceptance criteria                              |
| **UX Designer**         | `.claude/agents/ux-designer.md`            | Main session (it shows mockups and iterates)   | No (only `design/`) | Mockups (an artifact), `HANDOFF.md` and `## Design handoff` |
| **Developer**           | `.claude/agents/developer.md`              | Subagent or main session                       | Yes                 | Branch, PR, `## Dev handoff`                                |
| **Tester**              | `.claude/agents/tester.md`                 | Subagent, read-only                            | No                  | `## QA report` on the PR                                    |
| **Security reviewer**   | `.claude/agents/security-reviewer.md`      | Subagent, read-only                            | No                  | `## Security review` on the PR                              |
| **Code review**         | `.github/workflows/claude-code-review.yml` | GitHub Action                                  | No                  | Inline comments and a summary                               |

Mockup pages and screenshots are not kept in the repository (#170): the UX Designer publishes
them as a private artifact, and `design/<n>-<slug>/` holds only `HANDOFF.md` (with the artifact's
link at the top) and, when needed, text tools. `.gitignore` refuses `design/**/*.png` and
`design/**/*.html`.

"Main session" roles are started by asking for them in the conversation ("as the
Product Owner agent, write a ticket for ..."), after reading their file; the
conversation is where the product owner answers. Subagent roles are started with the
Agent tool (`subagent_type: developer`, `tester`, `security-reviewer`) or by asking
Claude Code to "use the tester agent on PR #M".

## The flow

```
 request ──► Product Owner agent ──► issue [status:needs-approval]
                                        │ product owner approves
                    ┌───────────────────┴──────────────────┐
          needs-design                                no design
   [status:ready-for-design]                    [status:ready-for-dev]
         UX Designer                                      │
   mockups ─► [status:design-review]                      │
         product owner approves ──► [status:ready-for-dev]
                                                          │
                                   Developer [status:in-progress]
                                   branch ticket/<n>-<slug>, PR into main
                                   ──► [status:in-review]
                                                          │
                ┌─────────────────────────┬───────────────┴──────────┐
             Tester               Security reviewer          Claude code review
       qa:passed / qa:failed   security:passed / ...      (automatic, on the PR)
                └─────────────────────────┴──────────────────────────┘
                        failed or changes requested ──► fixed by the main
                        session (small) or the Developer (larger), see
                        "Fixing findings"; only the findings are checked again
                                                          │
                       all green ──► product owner merges into main
                       (Closes #<n> closes the issue) ──► deploys on the VPS
```

Tester, Security reviewer and the automatic review work on the PR at the same time.
The Security reviewer is required when the PR touches permissions, the panel's routes,
the OBS pages, keys or secrets, storage, outside services, dependencies or
`.github/`; for a pure game-rule or text change the product owner may skip it.

## Keeping it fast

The product owner's decisions on this (after ticket #126, where every round took an
hour or more): checks sized to the risk, small fixes made on the spot, questions asked
before the code.

### Lanes

The Product Owner agent writes the lane in the ticket (`## Lane`), and the product
owner approves it with the ticket.

| Lane         | When                                                                                                                         | After the Developer                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **S** small  | A bug, a text, a small change in one area that touches none of the areas for which the Security reviewer is required (above) | One review only: the Tester's quick check                       |
| **M** normal | Everything else                                                                                                              | Tester and Security reviewer (when required, above) in parallel |
| **L** large  | Several PRs (the ticket says how it splits)                                                                                  | As M, for each PR                                               |

The automatic code review runs on every PR, in every lane.

The rule above on when the Security reviewer is required overrides the lane. If the
final diff of a lane S ticket touches any of the areas that rule lists (the panel's
routes and `.github/` included), the ticket moves up to lane M: the Developer
says so in the PR, the product owner is told, and both reviewers run.

### Time limits

Every role works to a budget and reports what it left unchecked instead of going past
it.

| Step                       | Budget |
| -------------------------- | ------ |
| Tester, first check (S)    | 15 min |
| Tester, first check (M, L) | 30 min |
| Security reviewer          | 15 min |
| Any re-check after a fix   | 10 min |

A check covers **a chosen set of cases, not every combination**: the defaults, plus
the worst cases for what changed (longest name, most players, two-digit values, 375 px,
1440p, webcam off, the player's view). A full sweep of every combination runs only
when an acceptance criterion asks for one, and then only once per PR, as a script.

### Questions before the code

Before writing code the Developer lists, in one `## Question` comment, every case the
ticket and the design leave undecided (edge layouts, limits, what happens when it
doesn't fit), each with a suggested answer. The product owner answers them all at
once. A doubt that comes up later:

- about **permissions, what OBS shows, keys and secrets, or a game rule**: stop and
  ask, as before;
- anything else: take the most sensible choice, write it in the PR under
  "Decisions taken for you", and carry on. The product owner can change it at review.

### Fixing findings

- **Small finding** (a clear fix of a few lines, in one area): the main session fixes
  it straight away, runs the suites, checks that point itself and replies on the PR.
  The automatic code review looks at the pushed fix, so someone other than its author
  always sees it. The Tester doesn't run again. Exceptions:
  - a **security finding of medium or above, or any finding on permissions, what OBS
    shows, keys or secrets, whatever its rating**: the Security reviewer re-checks
    that finding (10 min);
  - a **game-rule finding** (`src/game/`, `src/dice/`): the fix starts with a test
    that fails before it.

  Labels: the main session removes `qa:failed` in its reply, which lists what it
  checked, and doesn't set `qa:passed` (no one marks their own fix as passed). The
  product owner merges on that reply. `security:changes-requested` is removed only by
  the Security reviewer's re-check.

- **Larger finding**: the same Developer agent that built the PR is resumed (it keeps
  what it knows), and the reviewer re-checks only the findings plus the suites.
- One fix round, then the product owner decides: what's left becomes a follow-up or a
  note in the PR, not another full round.

### Running the roles

- The main session starts the Developer with the Agent tool, so it can be resumed for
  fixes. The Tester and the Security reviewer run in the background, in parallel.
- Each role reads only what its file lists, not every `context/` file.

## Labels

| Label                                            | Meaning                                       | Set by                                            |
| ------------------------------------------------ | --------------------------------------------- | ------------------------------------------------- |
| `status:needs-approval`                          | Ticket drafted, waiting for the product owner | Product Owner agent                               |
| `status:ready-for-design`                        | Approved, needs mockups                       | Product Owner agent, on the product owner's word  |
| `status:design-review`                           | Mockups ready for the product owner           | UX Designer                                       |
| `status:ready-for-dev`                           | Approved (design too, if any)                 | **Product owner** (or the PO agent on their word) |
| `status:in-progress`                             | The Developer has claimed it                  | Developer                                         |
| `status:in-review`                               | PR open, waiting for QA and reviews           | Developer                                         |
| `needs-design`                                   | The ticket's Design section says "Needed"     | Product Owner agent                               |
| `blocked:question`                               | A role is waiting for an answer               | Any role; removed by whoever answers              |
| `qa:passed` / `qa:failed`                        | Tester's verdict on the PR                    | Tester                                            |
| `security:passed` / `security:changes-requested` | Security reviewer's verdict on the PR         | Security reviewer                                 |
| `enhancement` / `bug`                            | Kind of ticket                                | Product Owner agent                               |

`status:` labels live on the **issue**; `qa:` and `security:` labels on the **PR**.
`scripts/studio-labels.sh` creates them all (idempotent).

Only the product owner approves (`ready-for-dev` after a design review), merges and
deploys. No agent marks its own work as passed.

## Handoffs

Every handoff is a comment with a fixed heading, so the next role finds it:

- `## Question` — on the issue, with `blocked:question`.
- `## Design handoff` — on the issue: chosen version, decisions quoted, states, open
  points.
- `## Dev handoff` — on the issue: PR link, what was built per acceptance criterion.
- `## QA report` — on the PR, linked from the issue: one row per criterion.
- `## Security review` — on the PR: findings by severity, what was checked.

Comments an agent posts on GitHub end with the footer
`Generated by [Claude Code](https://claude.ai/code)` and name the role:
`— Tester agent`.

## Branches and environments

- One branch per ticket, `ticket/<n>-<slug>`, from an up-to-date `origin/main`; the UX
  Designer creates it when there is a design, the Developer continues on it.
- Pull requests go into `main` (there is no staging). A merge doesn't deploy: the
  product owner runs `git pull && docker compose up -d --build` on the VPS, and
  `deploy-commands` when command options changed.
- Agents try changes with `npm test` and `npm run dev:panel` (in-memory database, fake
  Discord). They never use a `.env`, the production database, the real bot token or
  the VPS.

## Starting points

- "Write a ticket for ..." → Product Owner agent.
- "Design #N" → UX Designer.
- "Implement #N" → Developer; "fix the QA findings on #M" → the main session for small
  findings, the Developer for larger ones (see "Fixing findings").
- "QA PR #M" → Tester. "Security review PR #M" → Security reviewer.
- "Where are we?" → `gh issue list --label status:in-review` and friends, and
  `context/progress-tracker.md`.
