---
name: feature-planner
description: Use this skill ONLY for large, multi-day architectural features that
span multiple personas, introduce new database tables, or require a design decision
before any code is written. Examples: "plan the payment gateway integration",
"design the committee voting system", "architect push notifications".
Do NOT use for day-to-day feature additions — use new-feature for those.
Trigger on: "plan", "design", "architect", "how should we structure", "what's the approach".
---

# Feature Planning Skill

## Purpose
Prevent wasted iterations by thinking through the full implementation
before writing any code.

## Steps to Follow

### 1. Understand the Request
Restate what the user wants in 1-2 sentences.
Ask ONE clarifying question if anything is ambiguous.

### 2. Map the Impact
Every feature in this codebase follows a 4-layer stack. List every file needed:
- `src/types/` — new or updated TypeScript types
- `src/services/<persona>/` — Supabase query function
- `src/hooks/<persona>/` — React Query hook wrapping the service
- `app/(<persona>)/` — screen consuming the hook
- `src/components/<persona>/` — any new card/component needed
Also list any existing files that will be modified.

### 3. Identify Dependencies
- What must happen FIRST before other steps can start?
- What existing code will this touch or potentially break?
- Will this query return snake_case columns that need mapping to camelCase types?

### 4. Flag the Risks
- What's the hardest part?
- Does this involve a BottomSheet? If so, note that snapHeight needs manual tuning.
- Does the Supabase query return nested relations? Check column names match TS types.
- What would you need to verify in the Supabase dashboard?

### 5. Present the Plan
Format as a numbered checklist with [ ] checkboxes.
Each item must be one concrete, completable action.

### 6. Wait for Approval
Do NOT start coding until the user says "go ahead" or "looks good."
