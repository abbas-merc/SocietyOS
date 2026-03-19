# Project Changelog

Append-only log of every meaningful change made by Claude Code.
Format: [DATE] | [FILES CHANGED] | [WHAT WAS DONE] | [WHY]

---

2026-03-17 | CLAUDE.md, docs/architecture.md, docs/decisions.md, docs/database.md, docs/progress.md | Created optimized CLAUDE.md (55 lines) and full docs/ folder replacing 943-line original prompt | Minimize session token cost while preserving project-specific knowledge
2026-03-17 | .claude/memory/mistakes.md, .claude/memory/changelog.md, .claude/memory/context-snapshot.md, .claude/commands/*.md, CLAUDE.md | Bootstrapped autonomous self-maintenance system with memory files, slash commands, and session protocol | Enable Claude to maintain its own context, track errors, and minimize token usage across sessions
2026-03-17 | src/components/common/MediaPickerStrip.tsx (new), src/services/resident/issuesService.ts, app/(resident)/society/index.tsx, app/(admin)/society/index.tsx, package.json | Added photo & video attachment support to issue creation forms in both resident and admin screens; added attachment viewer in detail sheets | Feature request: allow residents and admins to attach up to 5 photos/videos per issue with upload to Supabase Storage bucket issue-photos
2026-03-18 | app/(committee)/* (9 new files), app/(support)/* (9 new files + 2 modified), src/services/resident/parkingService.ts, app/(resident)/profile/index.tsx, app/(admin)/profile/index.tsx | Built full Society Manager (committee) and Security (support) personas with Home/Community/Society/Profile tabs; added Change Password to resident and admin profiles; added createParkingLog service | New personas requested with green (#059669) and orange (#EA580C) accents respectively
