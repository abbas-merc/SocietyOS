---
name: done
description: Run after completing any task or subtask. Updates changelog, progress tracker, context snapshot, and any outdated docs/ files.
---

Run this after completing any task or subtask.

1. Append to @.claude/memory/changelog.md:
   [TODAY'S DATE] | [list files you modified] | [what you did in 1 line] | [why]

2. Update @docs/progress.md:
   - Check off [x] any completed items
   - Add any new tasks discovered during this work
   - Update priority order if needed

3. Rewrite @.claude/memory/context-snapshot.md fully:
   - Update "Current State" to reflect what the project can do now
   - Update "Active Branch / Feature"
   - Clear resolved blockers, add new ones
   - Update "Next Planned Steps"
   - Copy the 5 most recent changelog entries into "Recent Changes"

4. Check if any docs/ file is now outdated based on what changed:
   - If architecture changed → update docs/architecture.md
   - If new API endpoints added → update docs/api.md
   - If DB schema changed → update docs/database.md
   - If deploy process changed → update docs/deployment.md

5. Report: "Session state saved. X tasks completed, Y tasks remaining."
