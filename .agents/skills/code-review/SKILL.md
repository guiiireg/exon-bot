---
name: code-review
description: Independently review an Exon Bot change for correctness, regressions, and compliance with AGENTS.md.
---

# Code Review

Read `AGENTS.md` and identify the diff and expected behavior. Include relevant new files that are outside the Git diff. Use the `reviewer` sub-agent for an independent pass when available. Trace each changed behavior through its callers and tests.

Review functional correctness, error paths, security, and compatibility with the existing module contracts. Run relevant read-only checks and offline tests. Keep a review-only assignment read-only.

Report findings by severity, with file and line, triggering conditions, and concrete impact. Distinguish reproduced defects from risks and mention important verification gaps. If there are no findings, state that and list the checks performed.
