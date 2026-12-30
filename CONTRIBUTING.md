# Contributing to MergeGuard

Thank you for contributing to **MergeGuard** (`https://github.com/Gagan-k0/MergeGuard`)! Because MergeGuard is an AI code-review & engineering governance platform, we hold ourselves to the highest engineering, security, and architectural standards.

---

## 1. Repository & Branch Workflow

- **Canonical Repository:** `https://github.com/Gagan-k0/MergeGuard.git`
- **Default Branch:** `main` (always kept green: passing unit tests, typecheck, lint, and build).
- **Branch Naming Convention:**
  - `feat/<phase-or-scope>` (e.g., `feat/phase-1-core-diff-triage`)
  - `fix/<issue-or-bug>` (e.g., `fix/diff-hunk-right-line-offset`)
  - `docs/<topic>` (e.g., `docs/architecture-update`)
  - `chore/<task>` (e.g., `chore/ci-node24-matrix`)
  - `security/<topic>` (prefer private security advisories for vulnerabilities — see [SECURITY.md](./SECURITY.md))

---

## 2. Commit Message Convention (Conventional Commits)

Use clear, atomic commits following [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <concise imperative summary>

[optional body explaining WHY, design trade-offs, and linked issue]

Refs: #<issue-number>
```

Allowed `<type>` values: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`, `security`, `ci`.
Recommended `<scope>` values: `core`, `db`, `llm`, `context`, `tools`, `github`, `gitlab`, `web`, `cli`, `vscode`, `mcp`, `docs`.

---

## 3. Clean-Room & Intellectual Property Policy

- MergeGuard is an **original open-source project under Apache License 2.0**.
- Contributors must **never** copy, scrape, decompile, or import proprietary code, prompts, UI assets, or closed-source schemas from third-party commercial SaaS code-review products.
- All external open-source packages added to `package.json` must use permissive licenses compatible with Apache-2.0 (MIT, Apache-2.0, BSD-2/3-Clause, ISC).

---

## 4. Architecture Decision Records (ADRs) & Spec-First Rule

1. Every major architectural change or new subsystem must first update the relevant specification in `docs/` (`docs/00`–`17`, or add an ADR section in [docs/02-MONOREPO-TECH-STACK-AND-ENV.md](./docs/02-MONOREPO-TECH-STACK-AND-ENV.md)).
2. Keep shared logic inside `packages/*`; avoid duplicating diff parsing, scoring, LLM orchestration, or database queries across `apps/*`.

---

## 5. Pull Request Checklist

Before opening a PR against `main`:
1. **Types & Node 24 Compatibility:** `npm run typecheck` passes with zero errors; no TypeScript `enum` or constructor parameter properties (keep erasable TS syntax so `node --test` runs `.ts` natively).
2. **Tests:** `npm test` passes 100% offline (using `MockLlmProvider` and fixture diffs — never require live API keys in unit/CI tests).
3. **Lint & Build:** `npm --workspace=apps/web run lint` and `npm run build` pass cleanly.
4. **Security:** No secrets, `.env.local`, `.pem`, or `.sqlite` files committed; all untrusted PR inputs sanitized; webhook endpoints verify HMAC signatures.
5. **Documentation:** Update `docs/` and `README.md` if public APIs, CLI flags, or `.mergeguard.yaml` schema fields change.

---

## 6. GitHub Project Management & Governance (`M0`–`M8`)

For complete branch protection rules, GitHub Projects workflow, label sync, and release instructions, see [docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md) and [ROADMAP.md](./ROADMAP.md).

| Milestone | Scope | Spec Reference |
|---|---|---|
| `M0: Architecture & Docs` | Complete end-to-end specs, GitHub setup & governance | `docs/00`–`17` |
| `M1: Core + DB + Triage` | Monorepo, `node:sqlite` schema, diff parser, triage engine, 4-layer config | Phase 0–1 |
| `M2: Context Graph + Zero-Key AI` | Live code graph, Chat/CLI/Ollama/Cloud inference, 2-stage review pipeline | Phase 2 |
| `M3: Static Tools & Gates` | Secret/OSV/SAST/linter/`ast-grep` runner + Pre-merge Check Runs | Phase 3 |
| `M4: GitHub Bot & Tunnel` | GitHub App JWT, HMAC webhooks, PR suggestions, `@mergeguard` chat, Reverse Tunnel, worker | Phase 4 |
| `M5: Web Console & Audit` | Next.js UI (Triage, Walkthroughs, Chat Relay, Learnings, Analytics, RBAC, Audit Logs) | Phase 5 |
| `M6: CLI, IDE & MCP` | `mergeguard` CLI, Agent Skills, VS Code extension, Bidirectional MCP server | Phase 6 |
| `M7: Multi-Host & ChatOps` | GitLab/Bitbucket/Azure adapters, Jira/Linear, Slack/Teams/Discord, Reports | Phase 7 |
| `M8: Self-Hosting & Evals` | Docker Compose, hardened sandbox, PostgreSQL adapter, precision/recall evals | Phase 8 |
