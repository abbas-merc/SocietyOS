---
name: sync
description: Full maintenance sweep. Run after a long break or when files feel disorganized. Audits and updates CLAUDE.md, all docs/ files, progress.md, and context-snapshot.md.
---

Full maintenance sweep. Run this when starting work after a long break,
or when things feel disorganized. This is the heavy maintenance command.

1. Read ALL files in .claude/memory/ and docs/

2. Audit CLAUDE.md:
   - Remove anything that is now outdated or no longer true
   - Remove anything Claude already knows (generic framework knowledge)
   - Add anything project-specific that has been learned since last sync
   - Ensure it stays under 80 lines
   - Ensure Forbidden directories list is current

3. Audit each docs/ file:
   - Update any stale information based on changelog
   - Remove sections that no longer apply
   - Add sections for major new features added since last update

4. Audit docs/progress.md:
   - Archive completed items older than 2 weeks into a ## Completed section
   - Ensure active tasks are still relevant
   - Re-prioritize based on context-snapshot blockers

5. Audit .claude/memory/mistakes.md:
   - Check if any "Rule going forward" entries are NOT yet reflected
     in CLAUDE.md or docs/. If missing, add them now.

6. Rewrite context-snapshot.md from scratch based on current state

7. Report a summary:
   - Files updated and what changed
   - Rules from mistakes.md that were missing from docs (now added)
   - CLAUDE.md line count before and after
   - Any gaps found that need human input
