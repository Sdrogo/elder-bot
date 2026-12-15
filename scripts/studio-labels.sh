#!/usr/bin/env bash
# Creates or updates the studio's labels (context/studio-workflow.md -> Labels).
# Safe to run again. Needs gh logged in with write access:
#   bash scripts/studio-labels.sh            # the repository of this checkout
#   bash scripts/studio-labels.sh owner/repo
set -euo pipefail
repo="${1:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"

label() { # name colour description
  if gh api "repos/$repo/labels/$(printf %s "$1" | sed 's/:/%3A/g')" >/dev/null 2>&1; then
    gh api -X PATCH "repos/$repo/labels/$(printf %s "$1" | sed 's/:/%3A/g')" \
      -f color="$2" -f description="$3" >/dev/null
  else
    gh api "repos/$repo/labels" -f name="$1" -f color="$2" -f description="$3" >/dev/null
  fi
  echo "ok  $1"
}

label 'status:needs-approval'      'fbca04' 'Ticket drafted, waiting for the product owner'
label 'status:ready-for-design'    'c5def5' 'Approved, needs mockups'
label 'status:design-review'       'bfd4f2' 'Mockups ready for the product owner'
label 'status:ready-for-dev'       '0e8a16' 'Approved, ready for the Developer'
label 'status:in-progress'         '1d76db' 'Claimed by the Developer'
label 'status:in-review'           '5319e7' 'PR open, waiting for QA and reviews'
label 'needs-design'               'd4c5f9' 'The ticket needs mockups first'
label 'blocked:question'           'b60205' 'Waiting for an answer'
label 'qa:passed'                  '0e8a16' 'Tester: every acceptance criterion passes'
label 'qa:failed'                  'd93f0b' 'Tester: something fails, see the QA report'
label 'security:passed'            '0e8a16' 'Security reviewer: nothing medium or above'
label 'security:changes-requested' 'd93f0b' 'Security reviewer: see the security review'
label 'enhancement'                'a2eeef' 'New feature or request'
label 'bug'                        'd73a4a' 'Something is not working'
