---
name: feature-development
description: Plan, delegate, implement, test, review, and integrate new features, bug fixes, and functional changes in Exon Bot.
---

# Feature Development

## Discovery and Planning

Read `AGENTS.md` and the relevant project documentation.

Use `explorer` when codebase discovery is necessary. Define acceptance criteria, trace affected code paths, identify reusable components, and establish the implementation scope.

Use `implementation` for complex implementation planning.

Bring unresolved functional decisions and architectural changes to the project owner before implementation.

## Implementation

As the primary agent, delegate independent work when sub-agents are available.

- Use `developer` for implementation.
- Use `tester` for test development.
- Use the `discord-command` skill when creating or modifying Discord commands.

Give each agent a clear objective, file ownership, relevant context, constraints, and expected deliverables.

Parallelize independent tasks and avoid concurrent edits to the same files.

Keep responsibility for coordination and integration with the primary agent.

## Verification

Wait for dependent tasks to complete and integrate their results.

Format changed files with Prettier before final verification.

Delegate independent checks when appropriate:

- Use `norminette` and the `norminette` skill for coding convention compliance.
- Use `tester` for functional and regression testing.
- Use `reviewer` and the `code-review` skill for independent code review.
- Use the `security-audit` skill for security-sensitive changes.

Run `npm run check` on the integrated result.

Reconcile review findings, correct confirmed violations, and repeat affected checks after corrections.

Never weaken tests or disable validation rules to make an implementation pass.

## Acceptance

Use `validation` for complex or high-risk changes requiring independent acceptance verification.

Verify that the integrated result satisfies the acceptance criteria, respects the approved architecture, and passes all required checks.

Scale agent delegation and review depth to the complexity and risk of the task.

If sub-agents are unavailable, perform the required checks directly and report this limitation.

If a blocking issue cannot be resolved, report it rather than claiming completion.

## Delivery

Report:

- Delivered behavior.
- Agents and skills actually used.
- Modified files.
- Verification commands and results.
- Unresolved issues or decisions.
- Required manual verification.

Do not claim that unexecuted checks have passed.

Do not commit, push, register Discord commands, or deploy unless explicitly authorized.
