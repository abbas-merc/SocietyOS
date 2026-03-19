---
name: start
description: Run at the beginning of every Claude Code session to load project context, recent changes, and past mistakes. Use this before any other task.
---

Run this at the start of every new Claude Code session.

1. Read @.claude/memory/context-snapshot.md silently
2. Read @.claude/memory/mistakes.md silently
3. Read @docs/progress.md silently
4. Do NOT read any other docs unless the user's first task requires it
5. Respond with ONLY:
   - Current project state (1 sentence)
   - What was in progress last session (1 sentence)
   - Top 3 next steps from progress.md
   - Any open blockers
   - A reminder of the 3 most recent mistakes to avoid

Do not read source code files unless explicitly asked. Keep response under 20 lines.
