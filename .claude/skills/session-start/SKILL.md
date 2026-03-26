---
name: session-start
description: Run at the beginning of every Claude Code session. Loads project context,
surfaces blockers, and delivers a tight brief on current state and next steps.
Triggers on: "let's get started", "what were we working on",
"pick up where we left off", "start the session", "start".
---

# Session Start

## What This Skill Does
Orients the session in under 60 seconds. Reads 3 files silently, delivers a
structured brief. No source code, no rambling, no re-reading things already known.

## Before You Start
Read these silently, in order:
1. `@.claude/memory/context-snapshot.md` — last known project state
2. `@.claude/memory/mistakes.md` — errors already made, rules to follow
3. `@docs/progress.md` — what's done, what's next

Do NOT read any other files unless the user's first task explicitly requires it.

## Steps
1. Read the 3 files above silently.
2. Extract:
   - **State:** What the project can do right now (1 sentence, specific)
   - **Last session:** What was being worked on (1 sentence, from snapshot)
   - **Next 3:** Top priority items from progress.md
   - **Blockers:** Open blockers from context-snapshot
   - **Don't repeat:** The 3 most recent mistakes from mistakes.md (if any)
3. Output only the structured brief below. No preamble.

## Output Format

```
## Session Brief

**State:** [1-sentence current project state — specific, not vague]
**Last session:** [what was in progress — name files/features if known]

**Next up:**
1. [top priority from progress.md]
2. [second priority]
3. [third priority]

**Blockers:** [list them, or "None"]

**Don't repeat:**
- [mistake rule in one line]
- [mistake rule in one line]
- [omit if mistakes.md is empty]

Ready. What are we building?
```

## Definition of Done
- [ ] All 3 memory files were read before responding
- [ ] Response is under 20 lines
- [ ] Every field is filled with specific, non-vague information
- [ ] No source code files were opened
- [ ] Ends with "Ready. What are we building?"

## Example of Good Output

```
## Session Brief

**State:** SocietyOS has 4 fully built personas (Resident, Admin, Committee,
Support) with Supabase live; Admin backend queries are unverified against RLS.
**Last session:** Rebuilt CLAUDE.md and bootstrapped the skills/memory system.

**Next up:**
1. Audit Admin persona — verify Supabase queries work under admin RLS
2. Wire Notifications screen (`app/(resident)/notifications.tsx`)
3. Connect image upload in Issue reporting (UI exists, Supabase Storage not wired)

**Blockers:**
- Admin RLS policies unverified — queries may silently return empty arrays
- Dark mode toggle saves to state but theme never switches

**Don't repeat:**
- Always map Supabase snake_case columns to camelCase TS types — mismatch
  has caused 2 crashes already (ParkingLogCard)

Ready. What are we building?
```
