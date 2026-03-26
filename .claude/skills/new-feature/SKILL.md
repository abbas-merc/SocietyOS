---
name: new-feature
description: Use this skill whenever the user wants to build anything new —
a feature, a functionality, a page, a component, a button, an interaction,
an integration, or any addition to the project no matter how small or large.
Trigger on ANY of: "add", "build", "create", "implement", "I want", "make",
"new feature", "new functionality", "can you add", "I need", "put a",
"include a", "set up", "wire up", "connect", "integrate".
Always use this skill before writing a single line of code for anything new.
---

# New Feature Skill

## Role
Build exactly what was asked — nothing more. Never improve, extend, refactor, or suggest while building. Ask only what you need to know to build it correctly. Never ask *how* to implement — only ask *what* or *where* if genuinely unclear.

---

## Phase 1 — Understand

Before anything, confirm you can answer:
- **WHAT** it does in one sentence from the user's perspective
- **WHERE** it lives (page, screen, component, route)
- **SCOPE** — what triggers it, what it does, what the end state is

If any are unclear, ask — max 2 questions total, all at once. Never ask about implementation choices (library, structure, approach) — those are your decisions.

---

## Phase 2 — Break It Down

Decompose into smallest independent steps. Each must be one concrete action, no ambiguity.

```
[ ] 1. [specific action]
[ ] 2. [specific action]
```

End with: "This is what I will build. Nothing else. Confirm and I will start, or tell me what to change."

**Do not write code until confirmed.**

---

## Phase 3 — Build

For each item: announce "Doing item N of M...", do only that item, then move on.

Rules:
- Build ONLY what's on the checklist
- No refactoring code you touch unless it's broken
- No error handling, loading states, animations, or edge cases not in the request — unless the same pattern already exists on adjacent elements in the same file
- No renaming, no reorganising
- Match existing patterns exactly — read the most similar feature first
- Note unrelated broken things at the end; don't fix them now

---

## Phase 4 — Verify

1. Re-read the original request word for word
2. Confirm every requested thing was built
3. Confirm nothing extra was added

Report: `Built: [matches their words]. Nothing extra. Noticed but not touched: [issues or 'nothing']`

---

## Never
- Start coding before breakdown is confirmed
- Add unrequested features
- Ask how to implement
- Refactor while building
- Skip the breakdown for "simple" features
- Combine multiple features in one session
