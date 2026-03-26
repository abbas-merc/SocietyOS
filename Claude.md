# SocietyOS

A React Native Expo app for residential housing societies. Every person in the
building uses it daily — messaging neighbours, reporting issues, tracking
payments, and managing community activities. Four personas (Resident, Admin,
Committee, Support), each fully isolated by folder and route group.

## Run the Project
```bash
npx expo start            # Expo Go / dev server
npx expo start --ios      # iOS simulator
npx expo start --android
```

## Folder Structure
```
app/(auth)/         Login — Supabase email+password
app/(resident)/     5-tab navigator — fully built
app/(admin)/        5-tab navigator — UI built, backend TBD
app/(committee)/    Fully built (home, community, society, profile)
app/(support)/      Fully built (home, community, society, profile)
src/components/     common/ (shared) + <persona>/ (isolated, never cross-imported)
src/services/       supabase.ts (client) + <persona>/ (all DB queries)
src/hooks/          React Query wrappers, one folder per persona
src/store/          Zustand: authStore (session) + readStore (AsyncStorage)
src/mocks/          Mock data — only active when USE_MOCK=true in api.ts
```

## Stack
- **Runtime:** Expo SDK 54, React Native 0.81, expo-router 6 (file-based routing)
- **Styling:** StyleSheet.create() + useTheme() for tokens — Restyle Box/Text never used
- **State:** Zustand 5 (auth + client state), React Query 5 (server/cached data)
- **Backend:** Supabase (Postgres + Auth) — live by default
- **Forms:** react-hook-form + zod
- **Path aliases:** @/components, @/theme, @/store, @/hooks, @/services, @/types, @/mocks, @/utils

## Hard Rules

1. **Think before coding.** Reason through the full solution first. If the
   problem is complex, explain the approach before writing any code.
2. **Ask when unclear, never assume.** If a requirement is ambiguous, ask.
   Don't invent intent. Skip questions that are obviously answerable from
   the code.
3. **No unnecessary files or folders.** Create only what the feature
   actually needs. Don't scaffold speculative structure.
4. **Never repeat a mistake.** Every error goes in mistakes.md. Before
   starting any task, recall if a similar mistake was made before.
5. **Think from the user's perspective.** Every feature must feel good to
   use, not just work correctly. Check spacing, layout, flow, and edge
   cases unprompted. Fix UX issues without being asked.

## Non-Standard Patterns
- **USE_MOCK toggle:** All services check `USE_MOCK` in `src/services/api.ts`
  before hitting Supabase. Never hardcode data in screens.
- **Restyle is tokens-only:** `useTheme()` pulls colours/spacing into
  `StyleSheet.create()`. Never use `<Box>` or `<Text>` from Restyle.
- **Persona isolation:** Code never crosses persona folders, with two exceptions:
  `src/services/resident/issuesService.ts` and `src/hooks/resident/useIssues.ts`
  are shared by admin, committee, and support — they were built as shared utilities
  despite living in `resident/`. Do not create separate issue services per persona.
  `src/services/notificationsService.ts` is also cross-persona (lives at root of services/).
- **Custom BottomSheet:** Built with Reanimated + GestureDetector. Never
  add @gorhom/bottom-sheet or any third-party sheet library. `snapHeight`
  must be tuned manually — content is silently clipped if too small.
- **Read state is client-only:** `useReadStore` tracks read/dismissed state for
  announcements, threads, and issues as Sets in AsyncStorage. `dismissAll(annIds, threadIds, issueIds)`
  batch-persists multiple dismissals at once. Nothing read-related touches Supabase.
- **Navigation:** Tab switches use `router.replace()`. Stack pushes use
  `router.push()`. Role-based redirect lives in `app/_layout.tsx` only.
- **snake_case ↔ camelCase:** Supabase returns snake_case (`created_at`,
  `flat_number`, `full_name`). TS types use camelCase (`dateCreated`,
  `flatNumber`, `name`). Always map explicitly — mismatch causes crashes.
- **Persona accent colours:** resident=#1A56DB, committee=#059669,
  support=#EA580C. Admin accent not yet standardised.
- **User's plain-language aliases:** User calls the committee persona "society manager"
  and the support persona "security". When user says "society manager" → committee.
  When user says "security" → support.
- **Issue assignment:** `assigned_to` column on `issues` table stores the role string:
  `'committee'|'support'|'admin'`. Auto-set on creation from category:
  maintenance/cleaning/utilities/other → `'committee'`, security → `'support'`, admin → `'admin'`.
  Committee and support screens filter to only their assigned issues client-side.
- **date-fns:** Use `date-fns@^2` only. v3+ ships pure ESM with `.js` extension
  imports that Metro cannot resolve. Symptom: `Unable to resolve "./eachDayOfInterval.js"`.
- **Shared notifications service:** `src/services/notificationsService.ts` is
  cross-persona (not in any persona subfolder). All 4 personas import from it.
  Returns `{ announcements, messages, issues }` filtered by `userId` and `role`.

## Definition of Done
A feature is done when it works exactly as described AND feels right to use:
- Behaviour matches the spec exactly
- Layout, spacing, and interactions are polished — no awkward gaps or jarring
  transitions
- Supabase query + hook + screen all wired (or mock fallback in place)
- `any` types minimised — define proper types for new data, don't add new `any`
- Manually verified from the user's point of view before calling it done

## Forbidden
- Never read: `node_modules/`, `node_modules_old/`, `.expo/`, `assets/fonts/`
- Never read `Claude.md` at root — it's the original 943-line scaffold prompt
- Never auto-load `.claude/memory/` files — only when explicitly commanded
