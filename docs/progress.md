# SocietyOS Progress Tracker

Last updated: 2026-03-17

## Next Priority (ordered)
1. **Audit Admin backend** — verify Supabase queries in `app/(admin)/` work with admin role RLS
2. **Image upload** — wire expo-image-picker + Supabase Storage for Issue photo attachments
3. **Dark mode** — create dark palette in `src/theme/theme.ts`, connect Settings toggle to theme
4. **Dark mode** — create dark palette in `src/theme/theme.ts`, connect Settings toggle to theme
5. **Error boundaries** — wrap each tab screen in an ErrorBoundary component
6. **Font loading** — confirm `useFonts(Inter)` is called in `app/_layout.tsx`
7. **Swipe gestures** — verify swipe-to-delete on FamilyMemberCard and VehicleCard
8. **Committee persona** — design + build screens (AGM, voting, levies)
9. **Support persona** — design + build screens (task assignment, maintenance tracking)
10. **Payment gateway** — integrate real payment provider (Razorpay recommended for India)

## Phase 1 — Foundation
- [x] Project scaffolded (Expo + TypeScript)
- [x] All dependencies installed
- [x] tsconfig.json with path aliases
- [x] app.json configured (scheme, expo-router plugin)
- [x] babel.config.js + metro.config.js with aliases

## Phase 2 — Design System
- [x] Theme tokens (palette, spacing, typography, borderRadii)
- [x] ThemeProvider
- [x] Button (primary, secondary, destructive, ghost)
- [x] Card (pressable + static)
- [x] Input (label, error, helper, focus)
- [x] Badge (status + urgency variants)
- [x] Avatar (initials, 4 sizes)
- [x] Divider
- [x] EmptyState
- [x] LoadingSkeleton (Reanimated shimmer)
- [x] ScreenHeader
- [x] SafeScreen
- [x] BottomSheet (custom Reanimated)

## Phase 3 — Auth
- [x] authStore (Zustand + Supabase session)
- [x] AuthGate (role-based redirect)
- [x] Login screen (email/password — Supabase)
- [ ] OTP screen (spec says phone+OTP — not yet implemented)

## Phase 4 — Resident Persona
- [x] Bottom tab navigator (5 tabs with unread badge)
- [x] Home screen (WelcomeBanner, CategoryCards, Announcements preview)
- [x] Community — Announcements (horizontal scroll, type colours, bottom sheet detail)
- [x] Community — Chats (list, unread count, FAB)
- [x] Society/Issues — filter bar, list, FAB, detail + add bottom sheets
- [x] Society/Parking — bay grid, parking logs accordion
- [x] Payments — total due card, due items, payment history filters
- [x] Profile/Info — hero, editable personal + flat details
- [x] Profile/Family — list, add/edit/remove, empty state
- [x] Profile/Vehicles — list, add/remove, empty state
- [x] Profile/Settings — toggles, font size, logout confirm

## Phase 5 — Services & Data
- [x] Supabase client (src/services/supabase.ts)
- [x] All resident services (issues, parking, payments, community, profile)
- [x] All hooks (useIssues, useParking, usePayments, useCommunity, useProfile)
- [x] All mock data files
- [x] USE_MOCK toggle pattern in api.ts

## Phase 6 — Admin Persona
- [x] Tab navigator (mirrors Resident)
- [x] Home, Community (with chat), Society, Payments, Profile screens (UI)
- [ ] Admin-specific backend wiring (verify Supabase queries work for admin role)
- [ ] Admin-only features: manage all residents' issues, post announcements, etc.

## Phase 7 — Committee Persona
- [ ] _layout.tsx (placeholder exists)
- [ ] Define committee-specific screens (AGM management, voting, finances)
- [ ] src/components/committee/ + src/hooks/committee/ + src/services/committee/

## Phase 8 — Support Persona
- [ ] _layout.tsx (placeholder exists)
- [ ] Define support-specific screens (assigned maintenance tasks, status updates)
- [ ] src/components/support/ + src/hooks/support/ + src/services/support/

## Known Gaps / Polish Items
- [x] Notifications screen — persistent dismissal, "Clear all", message notifications wired across all 4 personas (2026-03-21)
- [ ] Image upload in Issue reporting (UI exists, upload not wired)
- [ ] Real payment integration (currently Alert dialogs only)
- [ ] Dark mode (toggle saved to state but not applied to theme)
- [ ] Swipe-to-delete on Family Members and Vehicles (spec says gesture, check if implemented)
- [ ] Chat detail screen (`community/chat.tsx`) — verify full implementation
- [ ] ParkingBayGrid interaction (tap to reserve? verify behaviour)
- [ ] Error boundaries per tab screen
- [ ] Inter font loading in _layout.tsx (verify useFonts is wired)
