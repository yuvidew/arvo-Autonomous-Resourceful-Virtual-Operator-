---
description: Stage all changes, commit with a conventional-style message (feat:, fix:, delete:, update:), and push to main
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*)
---

## Context

- Current branch: !`git branch --show-current`
- Git status: !`git status --short`
- Staged and unstaged diff: !`git diff HEAD`
- Recent commits (for style reference): !`git log --oneline -5`

## Task

Stage, commit, and push the current changes to the `main` branch.

1. If the current branch is not `main`, stop and tell the user. Do not switch branches or push.
2. If there are no changes, say so and stop.
3. Do not stage files that likely contain secrets (`.env`, `credentials.json`, keys, etc.). Warn the user about them and leave them out.
4. Stage the changes with `git add`.
5. Write a commit message in this format: `<type>: <short imperative summary>`
   - Allowed types:
     - `feat:` new feature or capability
     - `fix:` bug fix
     - `update:` change or improvement to existing behavior
     - `delete:` removal of files or code
     - `refactor:` restructuring without behavior change
     - `docs:` documentation only
     - `chore:` tooling, config, dependencies
     - `style:` formatting only
     - `test:` adding or changing tests
   - Pick the type that best matches the diff. Keep the summary lowercase, under ~72 characters, with no trailing period.
   - Add a short body only if the change needs explanation.
   - End the message with:
     `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`
6. Commit, then run `git push origin main`.
7. Report the commit hash, message, and push result. If anything fails, show the error and do not retry blindly (never force push).

Extra instructions from the user (optional): $ARGUMENTS
