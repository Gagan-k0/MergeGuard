# 00 — Documentation Index, Complete Feature Parity Matrix & Roadmap

This index tracks **every** capability required to deliver a complete, free, open-source, enterprise-grade AI code review and governance platform inside **`https://github.com/Gagan-k0/MergeGuard.git`**.

---

## 1. Document Reading Order

| # | File | Focus |
|---|---|---|
| `00` | [00-INDEX-AND-ROADMAP.md](./00-INDEX-AND-ROADMAP.md) | Complete Free + Pro + Security + Enterprise feature parity matrix & Phase 0–8 roadmap |
| `01` | [01-SYSTEM-ARCHITECTURE-AND-FLOWS.md](./01-SYSTEM-ARCHITECTURE-AND-FLOWS.md) | System architecture & 11 sequence/data flows (incl. Issue Planner, Agent Loops, Chat Bridge & Tunnel) |
| `02` | [02-MONOREPO-TECH-STACK-AND-ENV.md](./02-MONOREPO-TECH-STACK-AND-ENV.md) | Monorepo layout, acyclic dependency DAG, Node 24/Next.js/DB stack, ADRs |
| `03` | [03-DATA-MODEL-AND-MIGRATIONS.md](./03-DATA-MODEL-AND-MIGRATIONS.md) | Relational schema (22 tables incl. Coding Plans, RBAC, Audit Logs, Security, Reports), state machines |
| `04` | [04-CODE-GRAPH-AND-CONTEXT-ENGINE.md](./04-CODE-GRAPH-AND-CONTEXT-ENGINE.md) | Live AST code graph, hybrid semantic index, external MCP context, 1:1 budgeter, Slop detector |
| `05` | [05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md](./05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md) | Zero-Key AI Bridges (Chat Relay, MCP, Agent CLIs, Ollama) + Cloud LLM router + 2-stage pipeline |
| `06` | [06-STATIC-TOOLS-AND-AST-GREP.md](./06-STATIC-TOOLS-AND-AST-GREP.md) | 50+ linter/SAST/supply-chain/IaC/OpenAPI registry, `ast-grep`, SARIF normalizer, sandboxing |
| `07` | [07-PRE-MERGE-CHECKS-AND-FINISHING.md](./07-PRE-MERGE-CHECKS-AND-FINISHING.md) | Built-in & NL pre-merge checks, Security gate, Finishing Touches, conflict helper, CI diagnosis |
| `08` | [08-TRIAGE-LEARNINGS-AND-CONFIG.md](./08-TRIAGE-LEARNINGS-AND-CONFIG.md) | Triage engine (`P0`–`P3`, External Gate), 4-layer config precedence, Adaptive Learnings |
| `09` | [09-GIT-HOST-AND-INTEGRATION-SPEC.md](./09-GIT-HOST-AND-INTEGRATION-SPEC.md) | GitHub/GitLab/Bitbucket/Azure adapters, Reverse Tunnel, Jira/Linear, Slack/Discord/Teams/Email |
| `10` | [10-WEB-APP-API-AND-UX-SPEC.md](./10-WEB-APP-API-AND-UX-SPEC.md) | Web Console UI, No-Key Chat Relay panel, RBAC/SSO/Audit UI, Metrics API & CSV exports |
| `11` | [11-CLI-IDE-AND-MCP-SERVER-SPEC.md](./11-CLI-IDE-AND-MCP-SERVER-SPEC.md) | `mergeguard` CLI (`init`, `plan`, `review`, `skills`, `tunnel`, `worker`), VS Code & JetBrains, 25 MCP tools |
| `12` | [12-SECURITY-TESTING-AND-OPS.md](./12-SECURITY-TESTING-AND-OPS.md) | Threat model, PR sandboxing, offline tests, precision/recall evals, Docker self-hosting |
| `13` | [13-IMPLEMENTATION-PLAYBOOK.md](./13-IMPLEMENTATION-PLAYBOOK.md) | Step-by-step Phase 0 -> Phase 8 build playbook with commands & verification gates |
| `14` | [14-USER-SETUP-AND-ONBOARDING.md](./14-USER-SETUP-AND-ONBOARDING.md) | Complete end-user setup guide for Zero-Key Chat, Ollama, GitHub PAT, GitHub App + Tunnel, Docker |
| `15` | [15-GITHUB-OPEN-SOURCE-GOVERNANCE.md](./15-GITHUB-OPEN-SOURCE-GOVERNANCE.md) | GitHub repo administration, branch protection, milestones, labels, CI & release process |
| `16` | [16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./16-CANONICAL-CONTRACTS-AND-SCHEMAS.md) | Canonical TypeScript interfaces, URL-safe IDs, `StorageRepository`, `AiInferenceEngine`, Relay JSON |
| `17` | [17-ISSUE-PLANNER-AND-AGENT-LOOPS.md](./17-ISSUE-PLANNER-AND-AGENT-LOOPS.md) | Issue Planner (`@mergeguard plan`), Issue Triage, Agent Skills/Hooks & Self-Healing Loops |

---

## 2. Exhaustive Feature Parity Matrix (Every Tier -> 100% Free & Open Source)

Cross-checked against every publicly documented CodeRabbit Free, Essentials/Pro, Pro Plus (Security), and Enterprise capability — plus MergeGuard's Zero-Key Normal-Chat innovation:

| Category | Capability | Where Implemented | Phase |
|---|---|---|---|
| **Zero-Key AI** | **Normal-Chat Bridge (MCP):** Run PR/diff reviews directly inside Antigravity / Claude / Cursor chat with zero API key | `apps/mcp`, `packages/llm` | P2 / P6 |
| | **No-Key Chat Relay:** 1-click redacted Context Prompt Pack -> paste into any web AI chat -> paste response -> publish | `apps/web`, `apps/cli` | P2 / P5 |
| | **Installed Agent CLI Bridge:** Auto-invoke local authenticated `claude` / `codex` / `gemini` / `opencode` CLIs | `packages/llm` | P2 |
| | **Local Free Models:** Native Ollama, LM Studio, vLLM offline inference | `packages/llm` | P2 |
| | **Optional Cloud API Keys:** Gemini, OpenAI, Anthropic, OpenRouter with fast/deep task routing | `packages/llm` | P2 |
| **PR Reviews** | Multi-layered line-by-line bug, security, race-condition, null-safety & logic comments + **Stage 3 Critic Verifier** | `packages/core` | P2 |
| | Native one-click ```` ```suggestion ```` commit patches + **AI Agent Handoff Prompt** per comment | `packages/core`, `packages/git-hosts` | P2 / P4 |
| | Rebase-safe incremental reviews (`last_reviewed_sha`), duplicate fingerprints & auto-resolved threads | `packages/core`, `packages/git-hosts` | P2 / P4 |
| | Rate-limit free unlimited public & private repositories | `packages/db`, `packages/git-hosts` | P4 |
| **Walkthroughs** | High-level "What & Why" summary + dependency-ordered **Change Stack** + collapsible `<details>` toggle | `packages/core` | P2 |
| | Categorized Comment Buckets (**Inline**, **Outside Diff Range**, **Collapsible Nitpicks**, **Duplicate Grouping**) | `packages/core`, `packages/git-hosts` | P2 / P4 |
| | Context-driven Mermaid diagrams (`sequenceDiagram`, `flowchart`, `erDiagram`, `classDiagram`) | `packages/core`, `apps/web` | P2 / P5 |
| | Review Effort Score (`1–5`), Merge Risk (`Minimal`–`Critical`), optional poem, & **AI Slop Detector** | `packages/core`, `packages/context` | P2 |
| **Context Graph** | Live AST Structural Code Graph (imports, definitions, 1–2 hop callers, callees, sibling tests) | `packages/context` | P2 |
| | Local Hybrid Semantic Index (BM25 + optional dense embeddings RRF) | `packages/context`, `packages/db` | P2 |
| | Linked Knowledge Repositories (`knowledge_repositories`) + External MCP Server context ingestion | `packages/context`, `packages/integrations` | P5 / P7 |
| | 1:1 Context Budgeter & mandatory pre-flight `redactSecrets()` pass | `packages/context`, `packages/llm` | P2 |
| **Static Tools** | Language-aware runner for **50+ linters, SAST, IaC, secret/PII, API diff & container tools** | `packages/tools` | P3 |
| | `ast-grep` integration with built-in rules + repo `rule_dirs` / `util_dirs` & auto-fix patches | `packages/tools` | P3 |
| | SARIF v2.1.0 normalizer & finding deduplication against LLM outputs | `packages/tools` | P3 |
| **Security Suite** | **PR Security Review Gate:** Attack-surface delta mapping + blocking Security Check Run | `packages/core`, `packages/tools` | P3 / P4 |
| *(Pro Plus Free)* | **Supply-Chain & Lockfile Protection:** OSV vulnerability scan + suspicious `postinstall`/script check | `packages/tools` | P3 |
| | **Deep Codebase Security Scans:** On-demand & scheduled taint/exploitability audit + remediation patches | `packages/core`, `apps/web`, `apps/cli` | P3 / P5 |
| **Pre-Merge Gates** | Built-in checks: PR title/desc, Docstring coverage threshold (configurable, default 70–80%), Linked issue scope | `packages/core` | P3 |
| | Custom natural-language checks (`.mergeguard.yaml` & `.mergeguard/pre-merge-checks/*.yaml`) in Warning or Error mode | `packages/core`, `packages/git-hosts` | P3 / P4 |
| **Chat & Finishing** | `@mergeguard` commands: `review`, `full review`, `configuration`, `pause`, `resume`, `resolve`, `help` + Q&A | `packages/core`, `packages/git-hosts` | P4 |
| | Finishing Touches: checkboxes (`issue_comment: edited`), unit tests, docstrings, simplify, fix unresolved, **merge conflict helper** | `packages/core`, `packages/git-hosts` | P4 |
| | CI/CD Pipeline Failure Diagnosis from failed Actions/CI logs | `packages/core`, `packages/git-hosts` | P4 |
| **PR Triage** | Cross-repo queue + deterministic workflow states + explainable `P0`–`P3` scoring + **External-Evidence Gate** + actions | `packages/core`, `apps/web` | P1 / P5 |
| **Rules & Memory** | 4-layer enterprise config hierarchy (`.mergeguard.yaml` / `.coderabbit.yaml` import -> Central Repo -> Env YAML -> Defaults) | `packages/core` | P1 / P7 |
| | Auto-discovery of `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md` | `packages/core` | P1 |
| | Adaptive **Learnings** (auto-captured from PR replies) + Knowledge Base coverage analytics | `packages/db`, `packages/core`, `apps/web` | P2 / P5 |
| **Integrations** | GitHub (App + Webhooks + PAT + GHES), GitLab, Bitbucket, Azure DevOps | `packages/git-hosts` | P4 / P7 |
| | Jira & Linear (context + acceptance criteria check + create issue from comment) + GitHub Issues | `packages/integrations` | P7 |
| | Scheduled & custom NL Reports delivered to **Slack, Discord, MS Teams, Email** + interactive Slack Bot | `packages/integrations`, `apps/worker` | P5 / P7 |
| | **Knowledge Web Search** (optional doc lookup for validating library APIs/deprecations) | `packages/integrations` | P7 |
| **Enterprise Free** | **Reverse Tunnel (`mergeguard tunnel`):** Zero inbound firewall ports for private laptops & self-hosted Git | `packages/git-hosts`, `apps/cli` | P4 / P7 |
| *(Zero Paywall)* | **Custom RBAC & OIDC/SAML SSO** (optional Team mode; local mode stays zero-auth!) | `apps/web`, `packages/db` | P5 / P8 |
| | **Immutable Audit Logs** + SIEM/CSV export + **Programmatic Metrics & Learnings API (`/api/v1/*`)** | `packages/db`, `apps/web` | P5 / P8 |
| | Self-Hosted Docker Compose + Air-Gapped Ollama Mode + Hardened Non-Privileged Sandbox | `deploy/` | P8 |
| **Planning & Agents** | **Issue Planner (`@mergeguard plan`)** + Web Plan Editor (`/plans`) + auto-plan rules | `packages/core`, `apps/web`, `apps/cli` | P5 / P6 |
| | **Issue Root-Cause Triage** + **`mergeguard skills install`** + Agent Self-Healing Hooks (`--agent`) | `packages/core`, `apps/cli` | P4 / P6 |
| **Touchpoints** | Next.js Web Console (`/`, `/reviews/[prId]`, `/plans`, `/repos`, `/learnings`, `/security`, `/analytics`, `/audit`, `/settings`, `/setup`) | `apps/web` | P5 |
| | CLI (`init`, `skills`, `plan`, `review`, `triage`, `checks`, `security-scan`, `config`, `apply-review`, `tunnel`, `worker`) | `apps/cli` | P6 |
| | VS Code / Cursor / Windsurf / Antigravity extension + JetBrains plugin blueprint | `apps/vscode-ext` | P6 |
| | Bidirectional MCP Server (`25` tools across review, chat-bridge, planner, triage, learnings, security, reports) | `apps/mcp` | P6 |
