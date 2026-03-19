# Context Snapshot
Last updated: 2026-03-17

## Current State
SocietyOS is an 80-90% complete React Native Expo app with the Resident persona fully built (5 tabs, all screens, Supabase backend live), Admin UI built but backend unverified, and Committee/Support as route-group placeholders only.

## Active Branch / Feature
None — last work was documentation/tooling: CLAUDE.md optimisation + self-maintenance system bootstrap.

## Blockers
- Admin Supabase queries unverified (RLS policies may block admin seeing all residents' data)
- Notifications screen exists (`app/(resident)/notifications.tsx`) but content/wiring unclear
- Inter font loading in `app/_layout.tsx` not confirmed (useFonts hook may be missing)
- Dark mode toggle exists in Settings but is not wired to the Restyle theme

## Next Planned Steps
1. Audit Admin persona — read `app/(admin)/` screens and verify Supabase queries return admin-scoped data
2. Wire up Notifications screen — implement push notification service or at minimum an in-app list
3. Connect image upload in Issue reporting (UI exists; need expo-image-picker + Supabase Storage)
4. Apply dark mode — create dark palette variant in `src/theme/theme.ts`, wire toggle from settings store
5. Add error boundaries — wrap each tab screen in an ErrorBoundary component

## Recent Changes (last 5)
2026-03-17 | CLAUDE.md, docs/architecture.md, docs/decisions.md, docs/database.md, docs/progress.md | Created optimized CLAUDE.md (55 lines) and full docs/ folder replacing 943-line original prompt | Minimize session token cost while preserving project-specific knowledge
2026-03-17 | .claude/memory/*.md, .claude/commands/*.md, CLAUDE.md | Bootstrapped autonomous self-maintenance system with memory files, slash commands, and session protocol | Enable Claude to maintain its own context, track errors, and minimize token usage across sessions
