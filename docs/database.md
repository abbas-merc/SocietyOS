# Database (Supabase / PostgreSQL)

## Connection
Client is in `src/services/supabase.ts`. All queries go through this client.
Credentials come from environment/config — never hardcode.

## Inferred Tables (from service layer)

### profiles
Maps to `AuthUser` type. Linked to Supabase Auth `auth.users.id`.
| Column        | Type    | Notes                          |
|---------------|---------|--------------------------------|
| id            | uuid    | FK to auth.users               |
| name          | text    |                                |
| flat_number   | text    | e.g. "A-402"                  |
| wing          | text    |                                |
| phone         | text    |                                |
| role          | text    | resident / admin / committee / support |
| avatar_initials | text  |                                |
| move_in_date  | date    |                                |
| ownership     | text    | owner / tenant                 |

### issues
| Column        | Type      | Notes                          |
|---------------|-----------|--------------------------------|
| id            | uuid      |                                |
| title         | text      |                                |
| description   | text      |                                |
| category      | text      | maintenance/cleaning/security/utilities/admin/other |
| urgency       | text      | low/medium/high/urgent         |
| status        | text      | open/in_progress/resolved/closed |
| created_by    | uuid      | FK profiles.id                 |
| assigned_to   | uuid?     | FK profiles.id                 |
| created_at    | timestamptz |                              |
| photos        | text[]    | URLs                           |

### issue_updates
| Column        | Type      |
|---------------|-----------|
| id            | uuid      |
| issue_id      | uuid      |
| message       | text      |
| author_id     | uuid      |
| created_at    | timestamptz |

### family_members
| Column        | Type      |
|---------------|-----------|
| id            | uuid      |
| resident_id   | uuid      |
| name          | text      |
| relation      | text      |
| date_of_birth | date      |

### vehicles
| Column        | Type      |
|---------------|-----------|
| id            | uuid      |
| resident_id   | uuid      |
| plate         | text      |
| type          | text      |
| make_model    | text      |
| colour        | text      |

### announcements
| Column        | Type      |
|---------------|-----------|
| id            | uuid      |
| type          | text      | general/agm/maintenance/festival/emergency |
| title         | text      |
| body          | text      |
| created_at    | timestamptz |
| attachments   | text[]    |

### parking_bays / parking_logs
Implied by parking service — verify actual schema in Supabase dashboard.

### payments / payment_history
Implied by payments service — verify actual schema in Supabase dashboard.

## Read State (client-side only)
Announcement read state is tracked in `src/store/readStore.ts` using AsyncStorage,
NOT a database table. This is intentional (no per-user read receipts needed server-side yet).

## Row Level Security
Assumed to be enabled on Supabase. Each resident should only be able to read/write their own
data. Verify RLS policies in Supabase dashboard if queries return unexpected results.
