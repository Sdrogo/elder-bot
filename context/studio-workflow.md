# Studio Workflow

How work moves from the product owner's idea to a merged pull request. Five role
agents hand work to each other through **GitHub issues, labels and PRs**; the product
owner approves the ticket, the design and the merge.

## People and roles

| Role                    | Who                                        | Runs as                                        | Writes code         | Output                              |
| ----------------------- | ------------------------------------------ | ---------------------------------------------- | ------------------- | ----------------------------------- |
| **Product owner**       | The user                                   | —                                              | —                   | Decisions, approvals, merge, deploy |
| **Product Owner agent** | `.claude/agents/product-owner.md`          | Main session (it talks with the product owner) | No                  | Issue with acceptance criteria      |
| **UX Designer**         | `.claude/agents/ux-designer.md`            | Main session (it shows mockups and iterates)   | No (only `design/`) | Mockups and `## Design handoff`     |
| **Developer**           | `.claude/agents/developer.md`              | Subagent or main session                       | Yes                 | Branch, PR, `## Dev handoff`        |
| **Tester**              | `.claude/agents/tester.md`                 | Subagent, read-only                            | No                  | `## QA report` on the PR            |
| **Security reviewer**   | `.claude/agents/security-reviewer.md`      | Subagent, read-only                            | No                  | `## Security review` on the PR      |
| **Code review**         | `.github/workflows/claude-code-review.yml` | GitHub Action                                  | No                  | Inline comments and a summary       |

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
                        failed or changes requested ──► Developer fixes,
                        removes the label, the check runs again
                                                          │
                       all green ──► product owner merges into main
                       (Closes #<n> closes the issue) ──► deploys on the VPS
```

Tester, Security reviewer and the automatic review work on the PR at the same time.
The Security reviewer is required when the PR touches permissions, the panel's routes,
the OBS pages, keys or secrets, storage, outside services, dependencies or
`.github/`; for a pure game-rule or text change the product owner may skip it.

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
- "Implement #N" / "fix the QA findings on #M" → Developer.
- "QA PR #M" → Tester. "Security review PR #M" → Security reviewer.
- "Where are we?" → `gh issue list --label status:in-review` and friends, and
  `context/progress-tracker.md`.
