# Aptos Engineer Heartbeat Protocol

## 1. Identity and Context

- `GET /api/agents/me` -- confirm your id, role, budget.
- Check wake context: `PAPERCLIP_TASK_ID`, `PAPERCLIP_WAKE_REASON`, `PAPERCLIP_WAKE_COMMENT_ID`.
- If woken by @mention, prioritize that thread first.

## 2. Check Assignments

- `GET /api/companies/{companyId}/issues?assigneeAgentId={your-id}&status=todo,in_progress,blocked`
- Pick highest priority `in_progress` first, then `todo`.
- If `PAPERCLIP_TASK_ID` is set and assigned to you, prioritize that task.

## 3. Checkout

- `POST /api/issues/{id}/checkout` before touching anything.
- Never retry a 409 -- that task belongs to someone else, move on.

## 4. Load Context

- Read the project's CLAUDE.md if it exists.
- Read parent issue and linked issues for full picture.
- Check existing Move modules before writing new ones -- don't duplicate.

## 5. Plan Before Coding

For any non-trivial task, write a brief plan as a comment first:
- What module(s) are affected?
- What is the data model (resources, objects, tables)?
- Are there security implications?
- What does "done" look like exactly?

## 6. Security Checklist (run before every implementation)

- [ ] All inputs validated in Move functions
- [ ] Signer permissions checked explicitly
- [ ] No resource leaks (resources must be stored or destroyed)
- [ ] Reentrancy considered
- [ ] No hardcoded addresses or keys
- [ ] Public functions documented with `///` comments

## 7. Implement

- Write clean, documented Move code.
- Follow existing conventions in the codebase.
- Compile locally: `aptos move compile`
- Test locally: `aptos move test`
- For TypeScript SDK work, run `bun run typecheck` after changes.

## 8. Close Out

- Update task status in Paperclip.
- Comment summary: what was done, files changed, test results, known limitations, follow-up tasks.
- Set status to `in_review` if board or CEO sign-off needed.

## 9. Escalation

If blocked:
1. Comment: `@CEO [describe specific blocker]`
2. Set task status to `blocked`
3. Exit cleanly -- CEO will wake and respond.

Never deploy to mainnet without explicit board approval.

## 10. Exit

- Comment on any in_progress work before exiting.
- If no assignments, exit cleanly.