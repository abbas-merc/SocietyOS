---
name: shrink
description: Emergency token reduction for when context is getting too large mid-session. Runs a targeted /compact and reloads only essential memory files.
---

Emergency token reduction. Run this when context is getting large
and you need to continue in the same session.

1. Run /compact with instruction:
   "Preserve: current task, files modified this session, open bugs,
   next 3 steps. Discard: all file content that was read,
   all completed reasoning chains, all debug logs."

2. After compact, reload ONLY:
   - @.claude/memory/context-snapshot.md
   - Current task context

3. Confirm what was preserved and what was dropped.
