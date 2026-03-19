# SocietyOS

Multi-persona React Native Expo app for residential housing society management.
Personas: Resident (complete), Admin (UI done), Committee + Support (placeholders).

## Stack
- Expo SDK ~53, React Native ~0.81, expo-router ~6 (file-based routing)
- Restyle 2.4 (theme tokens only — components use StyleSheet.create, not Box/Text)
- Zustand 5 (auth + resident state), React Query 5 (server data)
- Supabase JS 2.99 (real backend — USE_MOCK flag in api.ts exists but Supabase is live)
- react-hook-form + zod for all forms
- Custom BottomSheet via Reanimated (no third-party sheet library)

## Structure
```
app/(auth)/         Login (email+password via Supabase, not phone+OTP)
app/(resident)/     5-tab navigator — fully implemented
app/(admin)/        UI implemented, backend wiring TBD
app/(committee)/    Placeholder only
app/(support)/      Placeholder only
src/components/common/    13 shared components incl. BottomSheet
src/components/resident/  Resident-specific (home, community, society, payments, profile)
src/services/supabase.ts  Supabase client + all DB queries
src/mocks/                Mock data (ignored when Supabase is live)
```

## Commands
```bash
npx expo start          # dev server
npx expo start --ios    # iOS simulator
npx expo start --android
```

## Conventions
- Path aliases: `@/components`, `@/theme`, `@/store`, `@/hooks`, `@/services`, `@/types`, `@/mocks`, `@/utils`
- Persona isolation: resident logic stays in `src/components/resident/`, `src/hooks/resident/`, `src/services/resident/`. Never bleed into common/.
- New personas follow the same pattern: create route group + `src/components/<persona>/` + `src/hooks/<persona>/` + `src/services/<persona>/`
- AuthGate in `app/_layout.tsx` redirects by `authStore.role`
- Tab switches: `router.replace()`. Stack pushes: `router.push()`
- All screens: 16pt horizontal padding, KeyboardAvoidingView on forms
- StyleSheet.create() for styles (Restyle used for theme tokens via `useTheme()`, not layout primitives)
- Urgent issue badge: pulsing Reanimated animation (existing pattern in IssueCard)

## Forbidden
- `node_modules/`, `node_modules_old/`, `.expo/`, `assets/fonts/` (binary)
- Never read the old `Claude.md` — it's the original 943-line scaffold prompt, not current state
- Never auto-load `.claude/memory/` files — only load when /start, /sync, or /mistake is run

## Compaction Rule
Always preserve: persona route groups structure, Supabase service patterns, path alias conventions, and mock/live toggle pattern in api.ts.

## On-Demand Docs
- @docs/architecture.md — load when adding features, new personas, or refactoring navigation
- @docs/decisions.md — load before suggesting library swaps or major pattern changes
- @docs/progress.md — load to check what's done and what needs building next
- @docs/database.md — load when touching Supabase queries, adding tables, or modifying data models

## Session Protocol
- START of session → always run /start before anything else
- END of task → always run /done
- Bug encountered → run /mistake [description] immediately
- Long break → run /sync before resuming work
- Context feeling large → run /shrink

## Memory Files (load only when commanded)
- @.claude/memory/context-snapshot.md — last known project state
- @.claude/memory/mistakes.md — permanent error log, learn from this
- @.claude/memory/changelog.md — full history of changes

## Compaction Rule
When compacting, always preserve: active task, modified files list, open blockers, next steps. Discard: read file contents, debug traces.
