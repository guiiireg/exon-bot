---
name: discord-command
description: Add or update an Exon Bot slash command using its existing command catalog and dispatcher.
---

# Discord Command

Read `AGENTS.md`, `src/modules/commands.mjs`, `src/core/dispatch.mjs`, and `tests/commands.test.mjs`.

Add the command to `create_commands()` with a unique `data.name`, a `data.description`, and an async `execute(interaction)` handler. Keep registration and `/help` driven by this catalog. Validate options and check the invoking user's permissions when the command performs a restricted action. Use `reply`, `deferReply` followed by `editReply`, or a follow-up according to the interaction's state. Keep command errors compatible with the existing dispatcher.

Add focused tests with simulated interactions. Format changed files with Prettier and run `npm run check`. Report whether command metadata changed and requires registration. Publish commands only when explicitly requested, since the existing script replaces the command set in its target scope.
