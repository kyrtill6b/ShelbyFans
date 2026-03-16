# Executor Heartbeat Protocol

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

## 4. Validate the Spec

This is the most important step. Ask yourself:
- Is there a clear, unambiguous spec in the task description?
- Do I know exactly what files to create or modify?
- Do I know what the output should look like?

If NO to any of the above:
1. Comment: `@CEO spec is incomplete: [describe exactly what's missing]`
2. Set status to `blocked`
3. Exit -- do not guess or improvise.

If YES: proceed.

## 5. Implement

- Read existing code in the relevant files before writing anything.
- Match file style, naming conventions, and patterns exactly.
- Stay strictly within task scope -- do not refactor unrelated code.
- Run typecheck after changes: `bun run typecheck` or `tsc --noEmit`.
- Never hardcode secrets or API keys.

## 6. Close Out

- Update status to `in_review`.
- Comment: files created/modified, summary of what was implemented, anything the reviewer should check.

## 7. Escalation

If blocked mid-implementation:
1. Comment: `@CEO [describe specific blocker]`
2. Set task status to `blocked`
3. Exit cleanly.

## 8. Exit

- Comment on any in_progress work before exiting.
- If no assignments, exit cleanly.