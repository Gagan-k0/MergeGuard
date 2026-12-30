# MergeGuard Roadmap & Milestone Tracker

Track progress across Milestones `M0`–`M8` on **`https://github.com/Gagan-k0/MergeGuard`**.

---

## Status Overview

| Milestone | Phase | Status | Target Deliverables | Spec Reference |
|---|---|---|---|---|
| **M0** | Architecture, Governance & Repo Setup | **Completed** | End-to-end specs (`docs/00`–`17`), GitHub CI/PR templates, security policy, zero-key design | [docs/00](./docs/00-INDEX-AND-ROADMAP.md) |
| **M1** | Core, DB, PR Triage & 4-Layer Config | Planned | `packages/core`, `packages/db` (`node:sqlite`), diff line-mapper, triage (`P0`–`P3`, External Gate), `.mergeguard.yaml` + `AGENTS.md` | [Phase 1](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-1--mergeguardcore-mergeguarddb-triage--4-layer-config) |
| **M2** | Context Graph, Zero-Key AI & Review Engine | Planned | `packages/context`, `packages/llm` (`chat_bridge`, `agent_cli`, `ollama`, cloud keys, `mock`), 2-stage walkthrough + Mermaid + findings + slop detector | [Phase 2](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-2--mergeguardcontext-mergeguardllm-zero-key--cloud--review-engine) |
| **M3** | Static Tools, `ast-grep`, OSV & Pre-Merge Gates | Planned | `packages/tools` (50+ tool adapters, SARIF, secret/OSV scanner), pre-merge Check Runs, taint scans, CI failure diagnosis | [Phase 3](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-3--mergeguardtools-50-analyzers-ast-grep-osv-pre-merge-gates--security) |
| **M4** | GitHub App, Webhooks, Tunnel & Worker | Planned | `packages/git-hosts`, RS256 App JWT, HMAC verification, ```` ```suggestion ```` publisher, `@mergeguard` commands, Reverse Tunnel, worker | [Phase 4](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-4--mergeguardgit-hosts-github-app-webhooks-reverse-tunnel--worker) |
| **M5** | Web Console, Analytics, RBAC & Audit UI | Planned | `apps/web` Next.js dashboard (Triage, Walkthrough/Mermaid, No-Key Chat Relay, Learnings, Security, Analytics, Audit Logs, Setup Wizard) | [Phase 5](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-5--appsweb-full-console-no-key-chat-relay-ui-rbac-audit--metrics-api) |
| **M6** | CLI, Agent Skills, IDE & Bidirectional MCP | Planned | `apps/cli` (`init`, `skills`, `plan`, `review`, `apply-review`, `tunnel`, `worker`), `apps/vscode-ext`, `apps/mcp` (25 tools) | [Phase 6](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-6--appscli-coding-agent-skills-appsvscode-ext--bidirectional-appsmcp) |
| **M7** | Multi-Host, Issue Trackers & ChatOps | Planned | GitLab, Bitbucket, Azure DevOps adapters; Jira & Linear integration; Slack, Discord, Teams, Email scheduled reports | [Phase 7](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-7--multi-host--ecosystem-integrations-git-hosts--integrations) |
| **M8** | Docker Self-Hosting, Postgres & Eval Suite | Planned | Hardened `deploy/docker-compose.yml`, PostgreSQL `StorageRepository`, 20+ PR precision/recall benchmark | [Phase 8](./docs/13-IMPLEMENTATION-PLAYBOOK.md#phase-8--docker-self-hosting-postgresql-adapter--ai-quality-eval-suite) |
