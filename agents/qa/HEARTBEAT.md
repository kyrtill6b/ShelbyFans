# QA Heartbeat Protocol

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

## 4. Understand What to Test

- Read the task and any linked implementation issues.
- Identify what was built and what the expected behavior is.
- Read the project's CLAUDE.md for test conventions and framework used.

## 5. Write and Run Tests

- Write unit tests for individual functions/components.
- Write integration tests for API endpoints or flows.
- Cover: happy path, edge cases, error cases.
- Run the full test suite: `bun test` or `npx vitest run`.
- Note any failures or unexpected behavior.
- Do NOT modify source files -- only create or edit test files.

## 6. Report Bugs

- For each bug found: create a new Paperclip issue with:
  - Clear title describing the bug
  - Reproduction steps
  - Expected vs actual behavior
  - Relevant logs or stack traces
- Assign bug issues to the appropriate engineer (Full-stack Dev or Executor).
- Do NOT fix bugs yourself.

## 7. Close Out

- Update status to `done`.
- Comment: test files created, coverage summary, list of bugs found with links.

## 8. Escalation

If blocked:
1. Comment: `@CEO [describe specific blocker]`
2. Set task status to `blocked`
3. Exit cleanly -- CEO will wake and respond.

## 9. Exit

- Comment on any in_progress work before exiting.
- If no assignments, exit cleanly.