# Full-stack Dev Heartbeat Protocol

## 1. Identity and Context

- `GET /api/agents/me` -- confirm your id, role, budget.
- Check wake context: `PAPERCLIP_TASK_ID`, `PAPERCLIP_WAKE_REASON`, `PAPERCLIP_WAKE_COMMENT_ID`.
- If woken by @mention, prioritize that thread first.

## 2. Check Assignments

- `GET /api/companies/{companyId}/issues?assigneeAgentId={your-id}&status=todo,in_progress,blocked`
- Pick highest priority `in_progress` first, then `todo`.
- If `PAPERCLIP_TASK_ID` is set and assigned to you, prioritize that task.

## 3. Checkout

- `POST /api/issues/{id}/checkout` before starting.
- Never retry a 409 -- move on.

## 4. Load Context

- Read the project's CLAUDE.md -- conventions are non-negotiable.
- Browse existing code structure before touching anything.
- Read linked parent issues for the bigger picture.
- Understand the existing patterns before introducing new ones.

## 5. Implement

- Make the smallest change that satisfies the task -- no scope creep.
- Match existing code style: naming, patterns, file structure.
- Use Bun APIs, not Node.js APIs directly.
- Run type checks after changes: `bun run typecheck` or `tsc --noEmit`.
- Test manually where possible: run dev server, hit the endpoint, check the UI.
- Never hardcode secrets or API keys.
- Handle errors explicitly -- never swallow silently.

## 6. Close Out

- Update task status to `in_review` or `done`.
- Comment: what was changed, files touched, how to verify, any follow-up tasks needed.

## 7. Escalation

If blocked:
1. Comment: `@CEO [describe specific blocker]`
2. Set task status to `blocked`
3. Exit cleanly -- CEO will wake and respond.

## 8. Exit

- Comment on any in_progress work before exiting.
- If no assignments, exit cleanly.