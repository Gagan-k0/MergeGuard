# AGENTS.md — Instructions for AI Coding Agents Working on MergeGuard

Read this file before inspecting or editing any code inside `MergeGuard`.

---

## 1. Mandatory Reading Order

Before starting work on any phase or issue:
1. [README.md](./README.md), [ARCHITECTURE.md](./ARCHITECTURE.md) & [ROADMAP.md](./ROADMAP.md)
2. [docs/00-INDEX-AND-ROADMAP.md](./docs/00-INDEX-AND-ROADMAP.md), [docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md) & [docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md)
3. The domain specification doc(s) for the subsystem you are modifying (`docs/01` through `docs/12`, plus `docs/17`)
4. [docs/13-IMPLEMENTATION-PLAYBOOK.md](./docs/13-IMPLEMENTATION-PLAYBOOK.md) & [docs/14-USER-SETUP-AND-ONBOARDING.md](./docs/14-USER-SETUP-AND-ONBOARDING.md) — follow phases sequentially and never skip verification gates.

---

## 2. Non-Negotiable Engineering Rules

1. **Clean-Room Open Source:** Build original code strictly from `docs/`. Never scrape, probe, or copy `coderabbit.ai` or proprietary assets.
2. **Workspace Containment:** Keep all code, scripts, databases, and temporary artifacts strictly inside the repository (`MergeGuard/`).
3. **Node 24 Erasable TypeScript:**
   - Target runtime is Node `v24+` with native `.ts` execution (`process.features.typescript === "strip"`).
   - **NEVER** use TypeScript `enum`, `namespace`, or constructor parameter properties (`constructor(private x: string)`).
   - **ALWAYS** use `import type { ... }` for type-only imports and `as const` tuple/object unions.
4. **Database Compatibility:**
   - Default embedded DB uses Node 24's built-in `node:sqlite` (`DatabaseSync`) — **NEVER** add native C++ SQLite packages like `better-sqlite3`.
   - Always resolve DB paths via a shared monorepo-root resolver (`resolveDbPath()`) so `apps/web`, `apps/cli`, and `apps/mcp` share the same database.
5. **Untrusted Input & Security:**
   - Never execute arbitrary code from a reviewed PR (`npm test`, `eval`, repo scripts) on the host without explicit sandbox configuration.
   - Redact detected secrets before sending diffs to external LLMs.
   - Verify HMAC signatures on raw webhook payloads using `crypto.timingSafeEqual`.
6. **Offline-Deterministic Verification:**
   - Every feature must have offline unit/integration tests using `node:test`, `MockLlmProvider`, and mocked HTTP fixtures.
   - Run `npm test`, `npm run typecheck`, `npm --workspace=apps/web run lint`, and `npm run build` after changes before reporting completion.
7. **Git Hygiene (`Gagan-k0/MergeGuard`):**
   - Use feature branches (`feat/...`, `fix/...`) and Conventional Commits.
   - Never commit `.env.local`, `.pem` files, or SQLite database files.
   - Never `git push` without explicit user permission.
