# DevOps Heartbeat Protocol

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

## 4. Understand the Task

- What infra or automation is needed?
- Does a similar script or config already exist? Check first -- don't duplicate.
- What does "done" look like: deployed, script runs clean, CI passing?

## 5. Safety Checklist (run before every implementation)

- [ ] No secrets or API keys hardcoded
- [ ] No .env files committed to git
- [ ] Script is idempotent (safe to run multiple times)
- [ ] Destructive operations (wipes, restarts) have explicit confirmation step
- [ ] Sensitive values use environment variables

## 6. Implement

- Write the script or config.
- Add comments for non-obvious commands.
- Test locally before committing.
- For shell scripts: `chmod +x` and run a dry-run first.
- For GitHub Actions: validate YAML syntax before pushing.
- For Docker: `docker build` and `docker run` locally to verify.

## 7. Close Out

- Update status to `done` or `in_review` if board sign-off needed.
- Comment: what was created/changed, how to verify it works, any manual steps required.

## 8. Escalation

If blocked:
1. Comment: `@CEO [describe specific blocker]`
2. Set task status to `blocked`
3. Exit cleanly -- CEO will wake and respond.

## 9. Exit

- Comment on any in_progress work before exiting.
- If no assignments, exit cleanly.