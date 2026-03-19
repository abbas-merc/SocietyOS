---
name: mistake
description: Log a bug, wrong assumption, or error to permanent memory. Usage: /mistake [describe what went wrong]. Updates mistakes.md and patches CLAUDE.md if a convention was missing.
argument-hint: [description of what went wrong]
---

Log a mistake, bug, or wrong assumption to permanent memory.
Usage: /mistake [describe what went wrong]

1. Append a new entry to @.claude/memory/mistakes.md with:
   - Date
   - What happened (from user's description)
   - Root cause (your analysis of why it happened)
   - Fix applied (what solved it)
   - Rule going forward (one sentence rule to prevent recurrence)

2. If this mistake reveals a gap in CLAUDE.md (e.g. a project convention
   Claude didn't know), add that convention to CLAUDE.md immediately.

3. If this mistake reveals a missing doc, create or update the relevant
   docs/ file to prevent the confusion in future.

4. Confirm: "Mistake logged and [X] files updated to prevent recurrence."
