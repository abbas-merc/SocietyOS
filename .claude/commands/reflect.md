# Deep Daily Reflection — Improve Everything

Run this at the start of each day.

## Step 1: Review Recent Git History
Run: git log --oneline -20
Run: git diff HEAD~5 HEAD --stat
Identify what was actually built in the last session.

## Step 2: Read Every Skill File
Read every file inside .claude/skills/
For each skill ask yourself:
- Are these instructions still accurate for this codebase?
- Are there patterns I've seen in the code that this skill doesn't account for?
- Are the trigger phrases specific enough?
- Is anything in here vague or generic?

## Step 3: Read Current CLAUDE.md
Ask yourself:
- Is anything here outdated?
- Did I discover anything about this codebase yesterday that should be here?
- Is anything missing that I had to figure out myself?

## Step 4: Read the 5 Most Recently Modified Files
Run: git diff --name-only HEAD~5 HEAD
Read those files carefully.
Ask yourself:
- What patterns do I see that no skill currently covers?
- What would a skill need to say to produce this output on the first try?

## Step 5: Make Concrete Improvements
For EVERY skill file:
- Remove anything vague or generic
- Add any pattern you saw in the code that the skill missed
- Tighten the trigger phrases
- Update the definition of done checklist

For CLAUDE.md:
- Add any project context you discovered
- Remove anything outdated
- Keep it under 120 lines

## Step 6: Report
Tell the user exactly:
- Which files you changed
- What specific line you added or removed
- Why that change will produce better output tomorrow
