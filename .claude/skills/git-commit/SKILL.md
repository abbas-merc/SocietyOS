---
name: git-commit
description: Use this skill whenever committing code, pushing to GitHub,
writing commit messages, staging changes, or managing Git history.
Trigger on: "commit", "push", "save to GitHub", "commit my changes",
"push this", "git commit", "save my work", "commit and push".
Always use this skill for any Git-related action. Never commit without review.
---

# Git Commit Skill

## Purpose
Every commit tells a story. A good commit message lets you (and future
collaborators) understand exactly what changed and why — without reading code.

## Before Every Commit — 3-Step Review

### Step 1: See What Changed
Run: git status
Run: git diff --staged (if anything is staged)
Run: git diff (if nothing is staged yet)

Read through ALL changed files. Understand what was built, fixed, or changed.

### Step 2: Decide What to Stage
Do NOT blindly run git add -A unless everything shown is intentional.
Check for:
- Debug logs or console.logs that should be removed
- Hardcoded secrets, API keys, or passwords (NEVER commit these)
- Temporary test files or commented-out code that shouldn't be committed
- Files that belong to a DIFFERENT feature (stage them separately)

Stage files deliberately:
git add [specific files or folders]
Use git add -p for large files to review chunk by chunk.

### Step 3: Write the Commit Message

## Commit Message Format

Use this exact format every time:

type(scope): short summary in present tense (max 72 chars)

[Optional body: explain WHY not WHAT. The diff already shows what changed.]

[Optional footer: Breaking changes, issue numbers, PR references]

## Commit Types
feat     → a new feature or user-facing addition
fix      → a bug fix
refactor → code restructure with no behavior change
style    → formatting, whitespace, missing semicolons (no logic change)
test     → adding or updating tests
docs     → documentation changes only
chore    → build system, dependencies, config files

## Scope Examples
Use the persona or feature name — match this project's structure:
resident, admin, committee, support, auth, community, society, payments, profile, services, skills

## Good vs Bad Commit Messages

BAD:  "fix bug"
BAD:  "update code"
BAD:  "changes"
BAD:  "wip"

GOOD: "fix(resident): resolve ParkingLogCard crash on snake_case data"
GOOD: "feat(society): add issue photo attachment upload to Supabase Storage"
GOOD: "refactor(community): extract chat thread transform into service layer"
GOOD: "chore(deps): remove claude package and clean reinstall node_modules"

## Rules
1. Never use past tense. Write "add feature" not "added feature"
2. Summary line max 72 characters
3. Body explains WHY, not WHAT
4. One logical change per commit — do not bundle unrelated changes
5. This project works directly on main — that's acceptable here.
6. No test suite exists in this project — skip test-related checks.

## After Committing

If pushing to GitHub:
- Run: git push origin [branch-name]
- If it's a feature branch, remind the user to open a Pull Request
- Suggest a PR title and description matching the commit summary

## Confirming with User
Always show the user:
1. Which files will be staged
2. The exact commit message you plan to use
Ask for approval before running git commit.
