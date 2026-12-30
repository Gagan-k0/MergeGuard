# 10 — Web Console, No-Key Chat Relay UI, RBAC, Audit Logs & Metrics API (`apps/web`)

Built with **Next.js App Router + TypeScript + Tailwind CSS** (`export const dynamic = "force-dynamic"` on DB-backed pages).

---

## 1. Web Console Pages (`apps/web/src/app/*`)

| Route | View & Core Capabilities |
|---|---|
| `/` | **Cross-Repo Triage Queue:** KPI strip (`P0`–`P3`, 4 workflow states), quick tabs (`All PRs`, `Requires Action`), filters, PR cards with explainable score breakdown, External Gate & Slop Risk pills, manual priority override, `"Sync Repo"`, `"Reset Demo"`, and `"Run Review"` (supports Zero-Key Chat Bridge or Direct AI!) |
| `/reviews/[prId]` | **Walkthrough, Mermaid & No-Key Chat Relay Inspector:**<br>- **Walkthrough Tab:** Summary, dependency-ordered Change Stack, rendered **Mermaid diagrams**, Effort `1–5`, Merge Risk, Attack Surface Delta, Slop score.<br>- **No-Key Chat Relay Tab:** When using Zero-Key Chat mode (`awaiting_external_ai`), displays 1-click **"Copy Context Prompt Pack"** + **"Paste AI Review JSON/Markdown & Apply"** -> instantly validates diff lines, saves findings, and publishes to GitHub!<br>- **Inline Findings Tab:** Grouped by bucket (`inline`, `outside_diff_range`, `nitpick`), severity/tool filter, ```` ```suggestion ```` patch, copyable **AI Agent Prompt**, **Create Jira/Linear Issue** button, resolve/dismiss controls.<br>- **Pre-Merge Checks Tab:** Pass/warn/fail gate details. |
| `/plans` | **Issue Planner & Coding Plan Editor:** Create/refine phased implementation plans from GitHub/Jira/Linear issues or prompts, inspect Code Graph impacted files, view plan version history, and copy/dispatch **Coding Agent Execution Prompts** |
| `/repos` | **Repositories, 4-Layer Rules & Code Graph:** Connect/sync repos, toggle `auto_review_enabled`, inspect resolved `.mergeguard.yaml` (or `.coderabbit.yaml` import) + `AGENTS.md`/`CLAUDE.md`, manage `knowledge_repositories` & external MCP servers, trigger Code Graph index |
| `/learnings` | **Adaptive Team Memory & KB Coverage:** Search repo/org learnings, inspect `usage_count` & source PR context, add/edit/promote/toggle/delete learnings |
| `/security` | **Security Scans, Attack Surface & Supply Chain:** Trigger codebase/PR security scans, inspect OSV dependency CVEs, CWE taint traces, exploitability notes & remediation patches |
| `/analytics` | **Metrics Dashboard, Reports & CSV Export:** PR cycle metrics, findings by severity/tool (`ast-grep`, `secrets`, `osv`, `llm`), KB coverage ROI, **Scheduled Reports Manager** (daily standup, weekly digest, custom NL prompts -> Slack/Discord/Teams/Email), **Export CSV / Markdown** |
| `/audit` | **Immutable Audit Logs & Governance (Enterprise Free!):** Searchable chronological log of priority overrides, config edits, learning updates, scans, RBAC changes, and API key actions + CSV/JSON export |
| `/settings` | **Platform Config, SSO/RBAC & API Keys:** Masked status for AI backends (`Chat Bridge`, `Agent CLI`, `Ollama`, optional Cloud Keys), Git Hosts, Reverse Tunnel status, Team Auth (`local` vs `oidc`), RBAC roles (`org_admin`, `maintainer`, `reviewer`, `viewer`), and `mg_` API keys |
| `/setup` | **Interactive Onboarding Wizard:** Step-by-step guided UI setup helping real users configure Zero-Key Chat Bridge (MCP/Relay), Ollama, GitHub PAT, or GitHub App + Reverse Tunnel in minutes! |

---

## 2. Complete REST, SSE & Programmatic Enterprise API (`/api/*` & `/api/v1/*`)

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/health` | `GET` | `{ ok, db, activeAiBackend, authMode, githubMode, workerAlive, workerLastSeen }` |
| `/api/prs` | `GET` | Filterable PR queue + unfiltered `summary` |
| `/api/prs/[id]/override` | `POST` | Set/clear manual priority override (`id` is URL-safe `pr_<16hex>`) + write `audit_logs` |
| `/api/sync` | `POST` | Sync open PRs from GitHub/GitLab/Bitbucket/Azure |
| `/api/seed` | `POST` | Reset offline demo dataset |
| `/api/reviews` | `GET` | List review runs |
| `/api/reviews/[runId]` | `GET` | Fetch review run, comments, pre-merge checks & chat relay prompt pack |
| `/api/reviews/run` | `POST` | Start review (`mode: "sync" \| "queue" \| "chat_bridge"`). Note: if background worker is offline (`workerAlive: false`), UI defaults to `"sync"` or `"chat_bridge"` so reviews never hang |
| `/api/reviews/[runId]/submit-relay` | `POST` | Submit Normal-Chat / Copy-Paste AI `ChatRelaySubmission` -> validates lines, persists & optionally publishes to GitHub |
| `/api/relays/pending` | `GET` | Lists review runs currently in `status = "awaiting_external_ai"` |
| `/api/local-review` | `POST` | Local IDE/CLI diff review endpoint sharing local Code Graph & Learnings (requires `Bearer mg_...` when `MERGEGUARD_AUTH_MODE=oidc`) |
| `/api/setup/status`, `/api/setup/test` | `GET`, `POST` | Onboarding wizard status & non-destructive connectivity check (Ollama / GitHub / LLM) |
| `/api/reviews/[runId]/stream` | `GET` | SSE live stage progress |
| `/api/reviews/comments/[commentId]` | `PATCH`, `POST` | Update status OR create linked Jira/Linear/GitHub issue from comment |
| `/api/repos`, `/api/repos/[id]/index` | `GET`, `POST`, `PATCH` | Manage repos, config overrides, knowledge repos & rebuild AST Code Graph |
| `/api/plans`, `/api/plans/[planId]` | `GET`, `POST`, `PATCH` | Generate, edit, version & hand off Issue Planner coding plans |
| `/api/issues/triage` | `POST` | Run root-cause Code Graph investigation for a Bug Issue |
| `/api/learnings`, `/api/learnings/[id]` | `GET`, `POST`, `PATCH`, `DELETE` | Full learnings CRUD + `usage_count` tracking |
| `/api/security/scans` | `GET`, `POST` | List/trigger codebase & supply-chain scans |
| `/api/analytics`, `/api/reports` | `GET`, `POST` | Metrics dashboard, CSV export (`?format=csv`), scheduled & on-demand reports |
| `/api/audit-logs`, `/api/api-keys` | `GET`, `POST`, `DELETE` | Governance audit log viewer/export & `mg_` key management |
| `/api/v1/metrics`, `/api/v1/learnings` | `GET` | Programmatic `Authorization: Bearer mg_...` enterprise warehouse endpoints (JSON & CSV) |
| `/api/webhooks/github`, `/api/webhooks/slack` | `POST` | Signed webhook receivers (`202 Accepted`) |
