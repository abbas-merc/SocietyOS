# SocietyOS Architecture

## System Overview

```
┌─────────────────────────────────────────────────────┐
│                    Expo App                          │
│                                                      │
│  app/_layout.tsx  ← AuthGate + providers             │
│       │                                              │
│       ├── app/(auth)/        Login (Supabase auth)  │
│       ├── app/(resident)/    5-tab bottom nav        │
│       ├── app/(admin)/       5-tab bottom nav (UI)  │
│       ├── app/(committee)/   Placeholder             │
│       └── app/(support)/     Placeholder             │
│                                                      │
│  src/store/        Zustand (auth, resident state)   │
│  src/services/     Supabase queries (real backend)  │
│  src/hooks/        React Query wrappers              │
│  src/mocks/        Static data (USE_MOCK=true only) │
└─────────────────┬───────────────────────────────────┘
                  │
                  ▼
         Supabase (PostgreSQL + Auth)
```

## Auth Flow

```
app launch
    │
    ▼
app/_layout.tsx (AuthGate)
    │
    ├── no session → /(auth)/login
    │       │
    │       └── Supabase signIn → sets authStore.role
    │
    └── session exists → reload from Supabase session
            │
            ├── role=resident → /(resident)/home
            ├── role=admin    → /(admin)/home
            ├── role=committee→ /(committee)
            └── role=support  → /(support)
```

## Data Flow (per feature)

```
Screen
  → useXxx() hook  (React Query)
      → xxxService.ts  (Supabase query or mock)
          → Supabase DB  (or src/mocks/*.mock.ts)
  → Zustand store  (for global state like auth, unread counts)
```

## Resident Tab Structure (5 tabs)

| Tab       | Route                          | Key Screens                        |
|-----------|--------------------------------|------------------------------------|
| Home      | (resident)/home                | WelcomeBanner, CategoryCards       |
| Community | (resident)/community/index     | Announcements (horizontal), Chats  |
| Society   | (resident)/society/ (top tabs) | My Issues, Parking bay grid        |
| Payments  | (resident)/payments/index      | Total due card, history            |
| Profile   | (resident)/profile/ (top tabs) | Info, Family, Vehicles, Settings   |

## Component Hierarchy

```
Common (src/components/common/)
  Button, Card, Input, Badge, Avatar
  Divider, EmptyState, LoadingSkeleton
  ScreenHeader, SafeScreen, BottomSheet

Resident (src/components/resident/)
  home/    WelcomeBanner, CategoryCard
  community/ AnnouncementCard, ChatListItem
  society/ IssueCard, IssueFilterBar, ParkingBayGrid, ParkingLogCard
  payments/ TotalDueCard, PaymentItem, PaymentHistoryCard
  profile/ FamilyMemberCard, VehicleCard
```

## Adding a New Persona

1. Add route group `app/(persona)/` with `_layout.tsx` + screens
2. Add `src/components/persona/` tree
3. Add `src/hooks/persona/` hooks
4. Add `src/services/persona/` services
5. Add role to `UserRole` type in `src/types/auth.types.ts`
6. Add redirect case in `app/_layout.tsx` AuthGate
7. Nothing in `common/` or `resident/` should need to change
