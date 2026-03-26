---
name: improve-skill
description: Use after completing any task to improve the skill that guided it.
Reads the skill file, identifies what was missing or unclear, proposes specific
changes, and waits for approval before writing. Trigger on: "improve the skill",
"update the skill", "that skill needs fixing", "improve-skill [name]".
---

# Improve Skill After Use

## Purpose
Skills get better by use. After any task, the skill that ran it should be
updated with whatever was missing, unclear, or skipped.

## Steps

1. Read the SKILL.md for the skill named in the user's request.
   Path pattern: `.claude/skills/<skill-name>/SKILL.md`

2. Based on the task just completed, identify:
   - What was missing from the skill?
   - What steps were unclear or skipped?
   - What patterns in the codebase the skill didn't know about?

3. Propose specific improvements — show old → new diff for each change.

4. Wait for user approval before writing the file.

## Rule
Only add what would have prevented a follow-up iteration.
No generic advice. Every line must reduce future friction.
