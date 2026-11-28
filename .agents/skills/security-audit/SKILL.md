---
name: security-audit
description: Audit Exon Bot for secret exposure, Discord permissions, and security risks.
---

# Security Audit

Read `AGENTS.md` and scope the audit. Check whether `.env` is ignored, tracked, or readable by other local users using Git and file metadata. Keep secret contents and values out of tool output and reports. Run `npm run norminette` and account for the existing scanner's file and pattern coverage.

Review requested Discord intents, installation scopes, bot permissions, and user authorization for restricted commands. Inspect interaction responses, logs, and command registration scope for exposure or unintended changes. Use source inspection and offline checks by default. Check effective settings on Discord only if the user has authorized that access, and distinguish those results from what the source shows.

Report confirmed findings and potential risks with severity, evidence, and remediation. Keep an audit-only assignment read-only.
