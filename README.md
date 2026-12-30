# MergeGuard

**100% Free & Open-Source End-to-End AI Code Review, PR Triage, Security Governance, CLI, IDE & Chat-Connected Engineering Platform**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Repository](https://img.shields.io/badge/GitHub-Gagan--k0%2FMergeGuard-181717.svg)](https://github.com/Gagan-k0/MergeGuard)

MergeGuard delivers the **entire end-to-end AI code review lifecycle** — including capabilities typically gated behind paid Pro, Security, and Enterprise tiers — completely **free and open source under Apache-2.0**, with **no mandatory paid API keys** required to start.

> **Project Status:** **Complete Architecture & Engineering Blueprint Ready (Pre-Implementation).**
> Every subsystem, end-to-end workflow, schema, zero-key AI chat bridge, security model, user setup guide, and phased build playbook is documented in [`docs/`](./docs/00-INDEX-AND-ROADMAP.md).

---

## Why MergeGuard Stands Apart

1. **Zero-API-Key & Normal-Chat Connected AI (Works Immediately With Your Existing Chat/Tools):**
   - **Normal Chat Bridge (MCP + Prompt-Pack Relay):** Connect MergeGuard directly to the AI chat you are already using (Antigravity, Claude, ChatGPT, Gemini, Cursor). MergeGuard assembles the 1:1 Code Graph + static analysis context, sends it to your chat via MCP or 1-click Copy/Paste Relay, validates the returned review lines, renders Mermaid diagrams, and posts to GitHub.
   - **Installed Coding-Agent CLI Auto-Bridge:** Automatically detects locally authenticated coding CLIs (`claude`, `codex`, `gemini`, `opencode`) when present.
   - **100% Offline Local Models:** Native **Ollama / LM Studio / vLLM** support (`qwen2.5-coder`, `deepseek-r1`) for private, zero-cost reviews.
   - **Optional Cloud API Keys:** Plug in Gemini, OpenAI, Anthropic, or OpenRouter keys anytime for unattended cloud webhooks.
2. **All Paid & Enterprise Capabilities Included Free (Zero Paywalls, Zero Seat Limits):**
   - Full PR Walkthroughs, logical file cohorts, multi-type Mermaid diagrams, effort/risk ratings, AI Slop detection, and native ```` ```suggestion ```` one-click fixes.
   - **Enterprise Security Suite:** Attack-surface delta mapping, taint & exploitability tracing, OSV supply-chain / lockfile scanning, secret/PII redaction, and merge-blocking Security Check Runs.
   - **Pre-Merge Quality Gates:** Title/description checks, docstring coverage thresholds, Jira/Linear/GitHub issue scope alignment, and custom natural-language policy checks (Warning or Error mode).
   - **Finishing Touches & CI Diagnosis:** Unit test generation, docstring generation, code simplification, merge-conflict resolution assistant, and failed CI build log diagnosis.
   - **Enterprise Governance Included Free:** Self-hosting, built-in **Reverse Tunnel** (for private networks/laptops with no public IP), **OIDC/SAML SSO + Custom RBAC**, immutable **Audit Logs**, **Multi-Org Analytics API & CSV Exports**, and **Scheduled Slack/Discord/Teams/Email Reports**.

---

## Quick Start Path for Real Users & Contributors

- **Want to understand every feature & flow?** Read [ARCHITECTURE.md](./ARCHITECTURE.md) and [docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md](./docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md).
- **Want to set up & run MergeGuard (Zero-Key Chat, Local Ollama, GitHub PAT, or GitHub App)?** Follow [docs/14-USER-SETUP-AND-ONBOARDING.md](./docs/14-USER-SETUP-AND-ONBOARDING.md).
- **Want to build MergeGuard phase-by-phase?** Follow [AGENTS.md](./AGENTS.md) and [docs/13-IMPLEMENTATION-PLAYBOOK.md](./docs/13-IMPLEMENTATION-PLAYBOOK.md).

---

## Complete Documentation Map

| Document | Scope |
|---|---|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Executive architecture, zero-key AI design, subsystem map & core invariants |
| [AGENTS.md](./AGENTS.md) | Mandatory rules & reading map for AI coding agents working on MergeGuard |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Git workflow (`Gagan-k0/MergeGuard`), branches, commits, PRs, Milestones `M0`–`M8` |
| [ROADMAP.md](./ROADMAP.md) | Live milestone & phase status tracker (`M0`–`M8`) |
| [CHANGELOG.md](./CHANGELOG.md) | Semantic versioning changelog |
| [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) | Open-source community participation standards |
| [SECURITY.md](./SECURITY.md) | Threat model, zero-trust PR isolation, secret redaction & reporting |
| [docs/00-INDEX-AND-ROADMAP.md](./docs/00-INDEX-AND-ROADMAP.md) | Complete Free + Pro + Security + Enterprise parity matrix & Phase 0–8 roadmap |
| [docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md](./docs/01-SYSTEM-ARCHITECTURE-AND-FLOWS.md) | Deep architecture & 10 end-to-end sequence/flow diagrams (incl. Zero-Key Chat Bridge & Reverse Tunnel) |
| [docs/02-MONOREPO-TECH-STACK-AND-ENV.md](./docs/02-MONOREPO-TECH-STACK-AND-ENV.md) | Monorepo layout, dependency DAG, Node 24/SQLite+Postgres stack, ADRs |
| [docs/03-DATA-MODEL-AND-MIGRATIONS.md](./docs/03-DATA-MODEL-AND-MIGRATIONS.md) | Full relational schema (PRs, Reviews, Checks, Graph, Security, RBAC, Audit Logs, Reports, Queue) |
| [docs/04-CODE-GRAPH-AND-CONTEXT-ENGINE.md](./docs/04-CODE-GRAPH-AND-CONTEXT-ENGINE.md) | Live structural AST code graph, hybrid semantic index, external MCP context, 1:1 budgeter, Slop detector |
| [docs/05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md](./docs/05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md) | Zero-Key AI Bridges (Chat Relay, MCP, Agent CLIs, Ollama) + Cloud LLM router + Diff line mapper |
| [docs/06-STATIC-TOOLS-AND-AST-GREP.md](./docs/06-STATIC-TOOLS-AND-AST-GREP.md) | 50+ linter/SAST/supply-chain/IaC/OpenAPI registry, `ast-grep`, SARIF normalizer, sandbox |
| [docs/07-PRE-MERGE-CHECKS-AND-FINISHING.md](./docs/07-PRE-MERGE-CHECKS-AND-FINISHING.md) | Built-in & NL pre-merge checks, Security gate, Finishing Touches, conflict assistant, CI diagnosis |
| [docs/08-TRIAGE-LEARNINGS-AND-CONFIG.md](./docs/08-TRIAGE-LEARNINGS-AND-CONFIG.md) | PR Triage (`P0`–`P3`, External Gate), 4-layer enterprise config hierarchy, Adaptive Learnings |
| [docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md](./docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md) | GitHub/GitLab/Bitbucket/Azure adapters, Reverse Tunnel, Jira/Linear, Slack/Discord/Teams/Email |
| [docs/10-WEB-APP-API-AND-UX-SPEC.md](./docs/10-WEB-APP-API-AND-UX-SPEC.md) | Next.js Web Console, No-Key Chat Relay UI, RBAC/SSO/Audit UI, Metrics API & CSV exports |
| [docs/11-CLI-IDE-AND-MCP-SERVER-SPEC.md](./docs/11-CLI-IDE-AND-MCP-SERVER-SPEC.md) | `mergeguard` CLI (`init`, `review`, `tunnel`, `worker`), Agent Skills, VS Code & JetBrains specs, 22 MCP tools |
| [docs/12-SECURITY-TESTING-AND-OPS.md](./docs/12-SECURITY-TESTING-AND-OPS.md) | Threat model, ephemeral sandboxing, offline test pyramid, AI precision/recall evals, Docker Compose |
| [docs/13-IMPLEMENTATION-PLAYBOOK.md](./docs/13-IMPLEMENTATION-PLAYBOOK.md) | Step-by-step Phase 0 -> Phase 8 build playbook with exact commands and gates |
| [docs/14-USER-SETUP-AND-ONBOARDING.md](./docs/14-USER-SETUP-AND-ONBOARDING.md) | Complete end-user setup guide (Zero-Key Chat Mode, Ollama, GitHub PAT, GitHub App + Tunnel, Docker) |
| [docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./docs/15-GITHUB-OPEN-SOURCE-GOVERNANCE.md) | GitHub repo setup, Branch Protection, Milestones, Labels, Projects & Release guide |
| [docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./docs/16-CANONICAL-CONTRACTS-AND-SCHEMAS.md) | Shared TypeScript interfaces, URL-safe ID helpers, `StorageRepository` & Relay JSON contracts |

---

## License

Licensed under the [Apache License 2.0](./LICENSE).
