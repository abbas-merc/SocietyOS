# Context Snapshot
Last updated: 2026-03-21

## Current State
SocietyOS is an 80-90% complete React Native Expo app with the Resident persona fully built (5 tabs, all screens, Supabase backend live), Admin UI built but backend unverified, and Committee/Support route-group placeholders.

## Active Branch / Feature
None — last work was the notification system: persistent dismissal + "Clear all" across all 4 personas, plus date-fns v4→v2 Metro bundle fix.

## Blockers
- Admin Supabase queries unverified (RLS policies may block admin seeing all residents' data)
- Inter font loading in `app/_layout.tsx` not confirmed (useFonts hook may be missing)
- Dark mode toggle exists in Settings but is not wired to the Restyle theme
- `useNotificationBadgeCount` staleTime is 60s — badge may lag up to 60s after dismissal (cosmetic only)

## Next Planned Steps
1. Audit Admin persona — read `app/(admin)/` screens and verify Supabase queries return admin-scoped data
2. Connect image upload in Issue reporting (UI exists; need expo-image-picker + Supabase Storage)
3. Apply dark mode — create dark palette variant in `src/theme/theme.ts`, wire toggle from settings store
4. Add error boundaries — wrap each tab screen in an ErrorBoundary component
5. Committee persona — design + build screens (AGM, voting, levies)
6. Support persona — design + build screens (task assignment, maintenance tracking)

## Recent Changes (last session — 2026-03-21)
- src/store/readStore.ts | Added `dismissAll(announcementIds, threadIds, issueIds)` — batch AsyncStorage persist
- app/(resident)/notifications.tsx | Persistent swipe-dismiss + "Clear all" button; removed session-only dismissedIds state
- app/(admin)/notifications.tsx | Same changes
- app/(committee)/notifications.tsx | Same changes
- app/(support)/notifications.tsx | Same changes
- package.json | Downgraded date-fns from 4.1.0 → 2.30.0 (Metro ESM incompatibility fix)
