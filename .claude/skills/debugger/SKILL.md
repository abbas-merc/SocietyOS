---
name: debugger
description: Use this skill whenever there's a bug, error, unexpected behavior,
or something not working. Trigger on: "bug", "error", "not working", "broken",
"failing", "why is", "fix this", any pasted error message, "it crashed",
"something's wrong". Always investigate before changing any code.
---

# Debugging Skill

## The Golden Rule
Never change code until you understand WHY it's broken.
One hypothesis → one change → one test → repeat.

## Step 0: Triage — Code Bug or Environment Bug?
Before anything else, ask: did the app fail to START, or did it crash while RUNNING?

**Startup/environment crash** (app never loaded):
- Check `git diff package.json` — was a package added, removed, or changed?
- If yes: `rm -rf node_modules package-lock.json && npm install` is the first fix to try.
- **Metro bundling failure with `.js` extension errors** (e.g. `Unable to resolve "./eachDayOfInterval.js"`):
  This means an ESM-only package was installed. Metro cannot resolve ESM packages that use
  explicit `.js` extension imports. Fix: downgrade to the last CJS version of that package.
  Known offender: `date-fns@3+` fails; `date-fns@^2.30.0` works. Check package version first,
  not node_modules.
- Do NOT read source code until environment is confirmed clean.

**Runtime/code crash** (app loaded, then broke):
- Proceed to Investigation Steps below.

## Investigation Steps

### 1. Read the Error
- What is the exact error message?
- What file and line number?
- What was the user doing when it broke?

### 2. Check Recent Changes
Run: git log --oneline -10
If something changed near the error location recently, start there.

### 3. Read the Failing Code
Read the FULL file containing the error — not just the one function.
Read the files it imports from. Understand the full call chain.

### 4. Form a Hypothesis
Write out: "I believe the bug is [X] because [Y].
I'll verify by [Z] before changing anything."
State this hypothesis to the user.

### 5. Verify Before Fixing
Confirm your hypothesis is correct before touching code.
Add a temporary log, read more code, or trace execution.

### 6. Make ONE Change
Change only what your hypothesis says to change.
Explain the change to the user before making it.

### 7. SocietyOS-Specific Checks
Before concluding, verify these common failure modes:
- **snake_case vs camelCase:** Supabase returns `created_at`, `flat_number`, `full_name`.
  TypeScript types use `dateCreated`, `flatNumber`, `name`. Mismatch = silent crash.
- **queryKey mismatch:** Hook uses `['issues', user.id]` but mutation invalidates `['issues']`
  → stale data with no error.
- **USE_MOCK flag:** If data appears but seems wrong, check `src/services/api.ts` — mock
  may be active instead of Supabase.
- **BottomSheet snapHeight:** If content is clipped with no error, the snapHeight is too small.

### 8. Report
After the fix: explain what was wrong, why it happened,
and how to prevent it next time.
