# AI-HUB

Monorepo SaaS platform for AI services. Packages: backend (NestJS 11), admin (Next.js 15), telegram-bot (NestJS 10), schemas (Mongoose). User-facing UI (ai-hub-ui) referenced in docs but missing from disk.

## Paperclip
- Project: AI-HUB (id: 10a0b467-67ff-425a-b022-2a6f967ea071)
- Workspace: /Users/tuan/Personal/ai-hub
- Standing task: CER-33 (Operate the company)

## Status (2026-03-14)
- Git initialized with .gitignore and pre-commit hooks (CER-34)
- Docker-compose setup complete (CER-36)
- No CI/CD pipeline (board directive: no GitHub Actions)
- .env files cleaned from git tracking (CER-45), .env.example files in place
- Backend coverage: 60%+, admin coverage: 69.55%, telegram-bot: 53%
- Health checks and structured error reporting added (CER-51)
- E2E integration tests: 14 suites, 124 tests (CER-50)
- Exchange rate refactoring sprint in progress (CER-58-61)

## Open Items
- ai-hub-ui: referenced but missing — awaiting board clarification
- Credential rotation needed (MongoDB Atlas, Redis Cloud, ImgBB keys were exposed)
