# MergeGuard

**100% Free & Open-Source End-to-End AI Code Review, PR Triage, Security Governance, CLI, IDE & Normal-Chat Connected Engineering Platform**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Repository](https://img.shields.io/badge/GitHub-Gagan--k0%2FMergeGuard-181717.svg)](https://github.com/Gagan-k0/MergeGuard)

MergeGuard is an open-source, clean-room engineering governance platform (`Apache-2.0`) designed to replicate and improve upon the entire end-to-end automated PR review lifecycle — **including features typically locked behind paid Pro, Security, and Enterprise tiers** — while running **with zero mandatory paid API keys**.

> **Project Stage:** **Architecture & Contributor Blueprint Complete (`M0`), Pre-Implementation.**
> Every flow, subsystem boundary, database table, TypeScript contract, security invariant, and phased build step is documented so any developer or AI agent can understand the whole system and contribute immediately.

---

## Why Naive AI Code Reviewers Fail (And How MergeGuard Works)

Most simple AI code-review scripts send a raw `git diff` straight to a single prompt and post whatever comes back. In real engineering teams, that breaks quickly:
- **Hallucinations & Missing Context:** Without knowing who calls a modified function three files away, AI misses breaking changes or invents imaginary bugs.
- **Line Offset `422` Failures:** LLMs frequently guess wrong line numbers outside Git diff hunks, causing GitHub to reject review comments.
- **Alert Fatigue & Duplicate Noise:** Re-commenting the same issue on every commit or force-push irritates developers.
- **API Paywall Friction:** Requiring paid API keys blocks individual developers and open-source contributors from trying the tool.

**MergeGuard solves every one of these architecturally:**

1. **Deterministic Foundation First:** Exact unified-diff hunk/line mapping, 50+ static linters/`ast-grep`/OSV lockfile checks, secret redaction, and rule-based PR Triage (`P0`–`P3`) run **before** AI inference.
2. **Dynamic Planner + 1:1 Context Engineering:** A planning pass builds a task graph from changed files, then pulls 1–2 hop AST Code Graph callers/tests, attack-surface deltas, team **Learnings**, repo rules (`.mergeguard.yaml`, `AGENTS.md`, `CLAUDE.md`), and linked Jira/Linear/GitHub tickets.
3. **Independent Stage 3 Critic / Verifier:** Candidate AI comments are cross-examined by a separate verification pass to discard hallucinated symbols, duplicate comments, and rule contradictions before posting.
4. **Rebase-Safe Incremental Reviews:** Tracks `last_reviewed_sha`, detects `git rebase` / force-push history rewrites cleanly, auto-resolves fixed threads, and suppresses duplicates via comment fingerprints.
5. **Zero-API-Key "Normal Chat" AI Bridge:** Connects directly into the normal AI chat you already use (Antigravity, Claude, ChatGPT, Gemini, Cursor via MCP or Copy/Paste Relay), locally installed agent CLIs (`claude`, `codex`, `gemini`), or offline **Ollama** models — **zero paid keys required**.

---

## Complete Feature Suite (100% Free & Open Source)

- **Automated PR Reviews & Walkthroughs:** Line-by-line bug, security, race-condition, and logic comments; native 1-click ```` ```suggestion ```` commit patches; copyable **AI Agent Handoff Prompts**; logical file-cohort summaries; auto-selected **Mermaid diagrams** (`sequenceDiagram`, `flowchart`, `erDiagram`, `classDiagram`); **Review Effort (1–5)**; **Merge Risk**; and **AI Slop / Bloat Detection**.
- **Enterprise Security Included Free:** Attack-surface delta mapping, OSV supply-chain & lockfile script guards, secret/PII detection & redaction, multi-file taint scans, and merge-blocking `security_gate` Check Runs.
- **Pre-Merge Quality Gates:** Built-in checks (PR title/desc, AST docstring coverage threshold, Jira/Linear/GitHub issue scope alignment) + custom natural-language policies in Warning or blocking Error mode.
- **Interactive `@mergeguard` Chat & Finishing Touches:** Walkthrough checkboxes and PR commands (`review`, `full review`, `generate unit tests`, `generate docstrings`, `simplify`, `fix unresolved`, `resolve conflicts`, `diagnose ci`, `create issue`, `configuration`, `pause`, `resume`, `resolve`).
- **Cross-Repo PR Triage Queue:** Deterministic workflow state classifier (`blocked_by_ci`, `waiting_on_author`, `ready_to_merge`, `awaiting_review`), explainable `P0`–`P3` scoring, **External-Evidence Gate**, and manual overrides.
- **Adaptive Learnings & 4-Layer Rules:** Auto-learns team conventions from PR replies, imports `.coderabbit.yaml` seamlessly, and reads `AGENTS.md` / `CLAUDE.md` / `.cursorrules`.
- **Multi-Host, ChatOps & Enterprise Governance:** GitHub (App + Webhooks + PAT + GHES), GitLab, Bitbucket, Azure DevOps; built-in **Reverse Tunnel** (`mergeguard tunnel`); Jira & Linear; scheduled reports to **Slack, Discord, MS Teams, Email**; optional **OIDC SSO + RBAC**, **Immutable Audit Logs**, and `/api/v1/*` CSV/JSON metrics.
- **Developer Touchpoints:** Next.js Web Console (`apps/web`), CLI (`apps/cli`), VS Code / Cursor / Windsurf extension (`apps/vscode-ext`), and Bidirectional MCP Server (`apps/mcp`).

---

## How the Codebase Is Organized (Contributor Quick Map)

```text
MergeGuard/
├── packages/
│   ├── core/          # Pure domain logic: diff parser, triage scorer, config loader, planner, review & critic pipeline
│   ├── context/       # AST structural code graph, attack surface delta, hybrid BM25 semantic index, slop detector, budgeter
│   ├── tools/         # 50+ linter/SAST/secret/OSV registry, ast-grep runner, SARIF normalizer, finding deduplicator
│   ├── llm/           # Zero-Key Chat Bridge, Agent CLI Bridge, Ollama, Cloud APIs (Gemini/OpenAI/Anthropic), Mock + Redactor
│   ├── db/            # StorageRepository (node:sqlite locally / Postgres in Phase 8), migrations, queue, audit logs, seed
│   ├── git-hosts/     # Unified GitHostAdapter (GitHub App JWT/HMAC/Checks/GraphQL, GitLab, Bitbucket, Azure) + Reverse Tunnel
│   └── integrations/  # Jira, Linear, Slack, Discord, Teams, Email, external MCP context client, optional web search
└── apps/
    ├── web/           # Next.js App Router dashboard, No-Key Chat Relay UI, analytics, audit logs & webhook endpoints
    ├── cli/           # `mergeguard` CLI (init, review, apply-review, triage, checks, security-scan, tunnel, worker)
    ├── vscode-ext/    # VS Code / Cursor / Windsurf local diff review sidebar, diagnostics & 1-click fixes
    └── mcp/           # Bidirectional MCP server (22 tools letting normal chat review PRs with zero API keys)
```

---

## Where to Start Reading

| If you want to... | Read this first |
|---|---|
| Understand the complete architecture & life of a PR | [ARCHITECTURE.md](./ARCHITECTURE.md) & [docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md](./docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md) |
| Set up MergeGuard locally (Zero-Key Chat, Ollama, PAT, GitHub App) | [docs/14-USER-SETUP-AND-ONBOARDING.md](./docs/14-USER-SETUP-AND-ONBOARDING.md) |
| Pick up an issue and start coding or testing | [CONTRIBUTING.md](./CONTRIBUTING.md), [AGENTS.md](./AGENTS.md) & [docs/13-IMPLEMENTATION-PLAYBOOK.md](./docs/13-IMPLEMENTATION-PLAYBOOK.md) |
| Manage branches, labels, milestones & releases on GitHub | [ROADMAP.md](./ROADMAP.md) & [docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md) |

---

## Complete Specification Index

| Document | Scope |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Senior architectural walkthrough: life of a PR, life of a Zero-Key review, module extension guide |
| [AGENTS.md](./AGENTS.md) | Mandatory rules & reading map for AI coding agents working on MergeGuard |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Git workflow (`Gagan-k0/MergeGuard`), branches, commits, PRs, Milestones `M0`–`M8` |
| [ROADMAP.md](./ROADMAP.md) | Live milestone & phase status tracker (`M0`–`M8`) |
| [CHANGELOG.md](./CHANGELOG.md) | Semantic versioning changelog |
| [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) | Open-source community participation standards |
| [SECURITY.md](./SECURITY.md) | Threat model, zero-trust PR isolation, secret redaction & reporting |
| [docs/00-INDEX-AND-ROADMAP.md](./docs/00-INDEX-AND-ROADMAP.md) | Complete Free + Pro + Security + Enterprise parity matrix & Phase 0–8 roadmap |
| [docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md](./docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md) | Deep architecture & 11 end-to-end sequence/flow diagrams |
| [docs/02-MONOREPO-TECH-STACK-AND-ENV.md](./docs/02-MONOREPO-TECH-STACK-AND-ENV.md) | Monorepo layout, dependency DAG, Node 24/SQLite+Postgres stack, ADRs |
| [docs/03-DATA-MODEL-AND-MIGRATIONS.md](./docs/03-DATA-MODEL-AND-MIGRATIONS.md) | Full relational schema (22 tables), state machines, indexes |
| [docs/04-CODE-GRAPH-AND-CONTEXT-ENGINE.md](./docs/04-CODE-GRAPH-AND-CONTEXT-ENGINE.md) | Live structural AST code graph, attack-surface delta, semantic index, 1:1 budgeter, slop detector |
| [docs/05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md](./docs/05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md) | Zero-Key AI Bridges, Cloud router, Planner -> Generator -> Critic Verifier pipeline, Rebase/Dedup |
| [docs/06-STATIC-TOOLS-AND-AST-GREP.md](./docs/06-STATIC-TOOLS-AND-AST-GREP.md) | 50+ linter/SAST/supply-chain/IaC/OpenAPI registry, `ast-grep`, SARIF normalizer, sandbox |
| [docs/07-PRE-MERGE-CHECKS-AND-FINISHING.md](./docs/07-PRE-MERGE-CHECKS-AND-FINISHING.md) | Built-in & NL pre-merge checks, Security gate, Finishing Touches, checkbox actions, CI diagnosis |
| [docs/08-TRIAGE-LEARNINGS-AND-CONFIG.md](./docs/08-TRIAGE-LEARNINGS-AND-CONFIG.md) | PR Triage (`P0`–`P3`, External Gate), 4-layer config hierarchy, Adaptive Learnings |
| [docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md](./docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md) | GitHub/GitLab/Bitbucket/Azure adapters, Reverse Tunnel, Jira/Linear, Slack/Discord/Teams/Email |
| [docs/10-WEB-APP-API-AND-UX-SPEC.md](./docs/10-WEB-APP-API-AND-UX-SPEC.md) | Next.js Web Console, No-Key Chat Relay UI, RBAC/SSO/Audit UI, Metrics API & CSV exports |
| [docs/11-CLI-IDE-AND-MCP-SERVER-SPEC.md](./docs/11-CLI-IDE-AND-MCP-SERVER-SPEC.md) | `mergeguard` CLI (`init`, `skills`, `plan`, `review`), VS Code & JetBrains specs, 25 MCP tools |
| [docs/12-SECURITY-TESTING-AND-OPS.md](./docs/12-SECURITY-TESTING-AND-OPS.md) | Threat model, ephemeral sandboxing, offline test pyramid, AI precision/recall evals, Docker Compose |
| [docs/13-IMPLEMENTATION-PLAYBOOK.md](./docs/13-IMPLEMENTATION-PLAYBOOK.md) | Step-by-step Phase 0 -> Phase 8 build playbook with exact commands and gates |
| [docs/14-USER-SETUP-AND-ONBOARDING.md](./docs/14-USER-SETUP-AND-ONBOARDING.md) | Complete end-user setup guide (Zero-Key Chat Mode, Ollama, GitHub PAT, GitHub App + Tunnel, Docker) |
| [docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md) | GitHub repo setup, Branch Protection, Milestones, Labels, Projects & Release guide |
| [docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md) | Shared TypeScript interfaces, URL-safe IDs, `StorageRepository` & Relay JSON contracts |
| [docs/17-ISSUE-PLANNER-AND-AGENT-LOOPS.md](./docs/17-ISSUE-PLANNER-AND-AGENT-LOOPS.md) | Issue Planner (`@mergeguard plan`), Issue Triage, Agent Skills/Hooks & Self-Healing Loops |

---

## License

Licensed under the [Apache License 2.0](./LICENSE) — see [NOTICE](./NOTICE).
