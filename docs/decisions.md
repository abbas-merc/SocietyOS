# Architectural Decisions

## StyleSheet.create() over Restyle's Box/Text primitives
Restyle is installed and the theme is defined, but components use `StyleSheet.create()` with
`useTheme()` to pull tokens. Do NOT refactor to Box/Text — this is intentional and consistent
throughout the codebase.

## Custom BottomSheet (not @gorhom/bottom-sheet or similar)
Built using Reanimated `useSharedValue` + `withSpring`. Keeps dependencies lean and avoids
native module linking issues with Expo Go. Do not add a third-party sheet library.

## Supabase (not Firebase or custom REST API)
Auth + database. Tables mirror the TypeScript types in `src/types/`. Real backend is live;
the `USE_MOCK` flag in `api.ts` exists for local dev without network but Supabase is default.

## expo-router (not React Navigation directly)
File-based routing. Group folders `(auth)`, `(resident)`, `(admin)`, etc. map to personas.
This is what enables clean persona isolation — do not restructure into a single navigator.

## Mock-first service pattern
Each service file checks `USE_MOCK` before querying Supabase. This allows offline/demo mode
without touching screen code. Maintain this pattern in all new service files.

## React Query for server data, Zustand for client state
React Query handles caching, loading, and refetch for Supabase data.
Zustand handles auth session, read-state for announcements, and any cross-screen client state.
Do not put server data into Zustand stores.

## No OTP login (spec vs reality)
The original spec called for phone+OTP. The actual implementation uses Supabase email+password.
Do not implement OTP unless explicitly asked — it would require Supabase phone auth setup.

## Persona isolation enforced by folder structure
Resident-specific code lives ONLY in `src/components/resident/`, `src/hooks/resident/`,
`src/services/resident/`. This makes it safe to add Committee/Admin without merge conflicts.
