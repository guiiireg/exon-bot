---
name: norminette
description: Run Exon Bot's existing JavaScript convention checks, identify violations of AGENTS.md, and verify fixes. Use for Norminette, Prettier compliance, or rechecking convention fixes.
---

# Norminette

Read the repository's `AGENTS.md` and run the existing checks from the repository root.

1. Run `npm run norminette` first. Run `npm run format:check` separately so a failure in one check does not hide the other.
2. Review the requested scope against `AGENTS.md`, especially English names and source text and externally required identifiers. Report each confirmed violation with its file, line, and applicable rule. Distinguish a tool failure or false positive from a code violation. Keep secrets out of the report.
3. When fixes are in scope, correct the reported violations, format the changed files with the existing Prettier configuration, and run `npm run check` to verify formatting, Norminette, and tests. If a check fails before the later checks run, execute the remaining read-only checks separately and report their status.
4. Summarize the commands run, confirmed findings, and any unresolved checks. For an audit-only request, leave files unchanged.

Use the existing commands and rules in `tools/norminette/`.
