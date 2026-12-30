# MergeGuard — Master System Architecture & Contributor Walkthrough

This guide explains **how MergeGuard works from first principles** so any open-source contributor, reviewer, or AI coding agent can understand the entire system end-to-end before touching a single line of code.

---

## 1. Architectural Philosophy: Why MergeGuard Is Built This Way

Traditional AI code review scripts fail in production for four predictable reasons:
1. **No Structural Context:** Sending raw diff hunks misses callers, interface contracts, migrations, and auth boundaries located in unmodified files.
2. **Self-Confirmation & Hallucinations:** Asking one LLM prompt to both discover bugs and validate them creates false positives, invented symbol names, and invalid diff line numbers (`422` errors from GitHub).
3. **History & Noise Blindness:** Naively re-reviewing on every commit or `git rebase` floods PRs with duplicate comments or unrelated upstream `main` diffs.
4. **API-Key Gatekeeping:** Forcing every user to configure paid API keys blocks individual developers and OSS teams.

MergeGuard replaces single-prompt diffing with a **6-layer hexagonal architecture**:

```text
Layer 1: Triggers & Ingestion       (Webhooks, Reverse Tunnel, Manual Sync, CLI, IDE, MCP)
Layer 2: Deterministic Signals      (Unified Diff Hunks, Triage Classifier, 50+ Linters/OSV/ast-grep)
Layer 3: Context Engineering        (AST Code Graph, Attack Surface, Hybrid Semantic Index, Rules & Learnings)
Layer 4: Plan -> Generate -> Verify (Dynamic Planner -> Stage 1/2 Generators -> Independent Critic Verifier)
Layer 5: Publishing & Feedback Loop (Idempotent Walkthrough, Multi-line Suggestions, Check Runs, Auto-Resolve)
Layer 6: Zero-Key & Cloud Backends  (Normal Chat MCP/Relay, Local Agent CLIs, Ollama, Optional Cloud APIs)
```

---

## 2. System Topology

```mermaid
flowchart TB
  subgraph External["External Platforms, Chat and Models"]
    GH["Git Hosts (GitHub, GitLab, Bitbucket, Azure)"]
    IT["Issue Trackers (Jira, Linear, GitHub Issues)"]
    CHAT["ChatOps (Slack, Discord, MS Teams, Email)"]
    AICHAT["Normal AI Chat (Antigravity, Claude, ChatGPT, Gemini via MCP or Relay)"]
    AIBACK["Local Models and APIs (Ollama, Agent CLIs, Gemini, OpenAI, Anthropic)"]
    DEV["Developers (Browser, CLI, VS Code, JetBrains, MCP Agent)"]
  end

  subgraph Apps["MergeGuard Applications"]
    WEB["apps/web (Next.js App Router UI + REST/SSE + Webhooks + Auth/RBAC)"]
    WRK["apps/cli worker (Async Job Queue + Cron Reports + Reverse Tunnel)"]
    CLI["apps/cli (Local Diff Audit, Triage, Checks, Security Scan, Setup Init)"]
    IDE["apps/vscode-ext (Sidebar TreeView, Diagnostics, Quick Fixes)"]
    MCP["apps/mcp (22-Tool Bidirectional MCP Server for Normal Chat)"]
  end

  subgraph Packages["Shared Domain Packages"]
    CORE["packages/core (Diff, Triage, Config, Planner, Generator, Critic Verifier)"]
    CTX["packages/context (AST Code Graph, Attack Surface, Semantic Index, Slop, Budgeter)"]
    TOOLS["packages/tools (50+ Linters, ast-grep, Secret/OSV Scanner, SARIF)"]
    LLM["packages/llm (Zero-Key Bridges, Cloud Router, Redactor, JSON Validator)"]
    GIT["packages/git-hosts (Webhooks, App JWT, Reverse Tunnel, Multi-Host Publishers)"]
    INT["packages/integrations (Jira, Linear, Slack, Discord, Teams, Email, External MCP)"]
    DB["packages/db (node:sqlite / Postgres Repository, Audit Logs, RBAC, Job Queue)"]
  end

  GH -->|"Signed Webhooks or Reverse Tunnel"| WEB
  DEV --> WEB
  DEV --> CLI
  DEV --> IDE
  DEV --> AICHAT
  AICHAT <-->|"MCP Tools or Prompt-Pack Relay"| MCP
  AICHAT <-->|"Copy/Paste Relay"| WEB

  WEB --> DB
  WEB --> CORE
  WEB --> GIT
  WRK --> DB
  WRK --> CORE
  WRK --> CTX
  WRK --> TOOLS
  WRK --> LLM
  WRK --> GIT
  WRK --> INT
  CLI --> CORE
  CLI --> CTX
  CLI --> TOOLS
  CLI --> LLM
  MCP --> DB
  MCP --> CORE
  MCP --> CTX
  MCP --> GIT
  LLM --> AIBACK
  GIT --> GH
```

---

## 3. End-to-End Walkthrough #1: The Life of a Pull Request

Follow a single PR (`acme/payments-api#294`) from `git push` to merge so you can see how every package collaborates:

1. **Step 1 — Webhook Ingestion & Instant Triage (`apps/web` + `packages/git-hosts` + `packages/core/triage`):**
   - GitHub sends `POST /api/webhooks/github` (`pull_request` `opened` or `synchronize`).
   - Route handler reads **raw UTF-8 bytes**, verifies `X-Hub-Signature-256` with `crypto.timingSafeEqual`, deduplicates `X-GitHub-Delivery` in `webhook_deliveries`, computes deterministic `workflowState` + explainable `P0`–`P3` score (enforcing the **External-Evidence Gate**), enqueues a `pr_review` job, and returns **`202 Accepted` in `<200ms`**.
2. **Step 2 — History & Rebase Check (`packages/git-hosts` + `packages/core/diff`):**
   - Worker claims the job inside an atomic transaction (`job_queue`).
   - If the PR was reviewed before (`last_reviewed_sha`), worker checks commit ancestry (`compare/{lastReviewedSha}...{headSha}`):
     - **`ahead`:** fetches incremental delta diff only, skipping files unchanged since last review.
     - **`diverged` / force-push / rebase:** detects history rewrite automatically, falls back to full `base_branch...headSha` diff so upstream `main` commits are never falsely flagged as PR author code.
   - Parses unified diff hunks into exact `validRightLines` sets per file and drops lockfiles/binaries/minified files.
3. **Step 3 — Deterministic Analyzers (`packages/tools` + `packages/context`):**
   - Runs built-in **Secret & PII Detector** + **OSV Supply-Chain & Lockfile Guard** + **Dangerous Sink Scanner** + matching **language linters & `ast-grep`** -> normalizes everything into `StaticFinding[]` (SARIF).
   - Updates incremental **AST Code Graph** (`code_graph_nodes` / `edges`), computes **Attack Surface Delta** (`newEndpoints`, `modifiedAuthBoundaries`, `newExternalSinks`), and computes **AI Slop Score** (`0–100`).
4. **Step 4 — 4-Layer Rules & 1:1 Context Assembly (`packages/core/rules` + `packages/context/budgeter`):**
   - Merges Defaults -> Env/UI Overrides -> Org Config Repo -> Repo `.mergeguard.yaml` (or `.coderabbit.yaml`) + `.mergeguard/pre-merge-checks/*.yaml` + `AGENTS.md`/`CLAUDE.md`.
   - Queries active **Learnings**, linked Jira/Linear/GitHub issue details, 1–2 hop AST callers & sibling tests, hybrid BM25 semantic chunks, and optional external MCP docs.
   - Packs everything to ~1:1 code-to-context ratio and runs **`redactSecrets()`** so zero secrets leave the boundary.
5. **Step 5 — Plan -> Generate -> Critic Verification (`packages/core/reviewPipeline` + `packages/llm`):**
   - **Review Planner (`fast` tier):** Builds a PR-specific investigation task graph (e.g., *"check migration rollback safety; verify callers of `chargeCard()`"*).
   - **Stage 1 Generator (`fast` tier):** Produces Walkthrough summary, grouped file cohorts, Mermaid diagram (`sequenceDiagram` / `flowchart` / `erDiagram` / `classDiagram`), Review Effort (`1–5`), and Merge Risk (`Minimal`–`Critical`).
   - **Stage 2 Generator (`deep` tier):** Analyzes numbered diff chunks + Code Graph context to produce candidate findings with ```` ```suggestion ```` patches and **AI Agent Handoff Prompts**.
   - **Stage 3 Critic Verifier (Anti-Hallucination Pass):** Independently audits candidate findings in a clean prompt (no generator reasoning bias) against actual diff lines, symbol existence, active `learnings`, and comment fingerprints (`fingerprint`). Drops contradicted/low-confidence (`<0.70`) or already-posted duplicate findings, recording `critic_dropped_count`.
   - **Line Validation & Categorized Buckets:** Comments on valid right-side diff lines go into **`inline`** (with ```` ```suggestion ```` + AI prompt); adjacent untouched-file/caller issues go into **`outside_diff_range`**; minor polish goes into collapsible **`nitpick`** `<details>` blocks; repeated patterns group cleanly without spam.
6. **Step 6 — Publish, Gate & Auto-Resolve (`packages/git-hosts`):**
   - Upserts single idempotent Walkthrough comment (`<!-- mergeguard:walkthrough -->`) sorted by **dependency-ordered Change Stack** with interactive Finishing-Touch checkboxes.
   - Publishes inline multi-line/single-line ```` ```suggestion ```` comments.
   - Auto-resolves earlier open threads whose flagged lines were cleanly fixed in this commit (`resolveThread`).
   - Publishes native GitHub Check Runs (`pr_title_desc`, `docstring_coverage`, `linked_issue_scope`, `security_gate`, and custom NL checks) in Warning or blocking Error mode.
7. **Step 7 — Interactive Loop & Team Memory (`@mergeguard`):**
   - Developers check boxes in the Walkthrough (`issue_comment: edited`) or reply `@mergeguard generate unit tests`, `@mergeguard diagnose ci`, `@mergeguard resolve conflicts`, or give feedback (*"Always use `logger.warn` in services"*).
   - Worker executes the command, saves newly extracted rules to `learnings`, and writes immutable `audit_logs`.

---

## 4. End-to-End Walkthrough #2: Zero-API-Key "Normal Chat" Review Flow

Don't have an OpenAI, Anthropic, or Gemini API key? MergeGuard runs cleanly anyway:

1. **Trigger:** Click **"Review via Chat"** in Web UI (`/reviews/[prId]`) or run `mergeguard review --prompt-only` (or ask your AI chat directly via MCP: *"Review PR #42 on Gagan-k0/MergeGuard"*).
2. **MergeGuard Does All Heavy Lifting:** Runs diff parsing, AST Code Graph, OSV/`ast-grep`/static checks, `redactSecrets()`, and stores a bounded **Prompt Pack** (`chat_relay_sessions`, `status = "awaiting_external_ai"`).
3. **Normal Chat Performs the Intelligence:**
   - **Automatic (MCP):** Antigravity / Claude Desktop / Cursor calls `mergeguard_claim_relay_prompt`, analyzes the code inside your active chat, and calls `mergeguard_submit_relay_result`.
   - **Universal Copy/Paste:** Copy the redacted Prompt Pack into any free browser chat (ChatGPT, Claude, Gemini), copy the JSON reply back into MergeGuard Web UI or `mergeguard apply-review`.
4. **MergeGuard Validates & Publishes:** Runs `parseRelayResponse()`, line validation, SARIF merging, saves the completed review & Mermaid diagram, and posts to GitHub if connected.

---

## 5. Contributor Extension Guide ("Where Do I Add X?")

| I want to add... | Touch these exact modules | Spec Reference |
|---|---|---|
| A new linter / SAST scanner | Register tool adapter in `packages/tools/src/catalog/` + SARIF mapper | [docs/06](./docs/06-STATIC-TOOLS-AND-AST-GREP.md) |
| A new AI provider or local CLI bridge | Implement `AiInferenceEngine` in `packages/llm/src/providers/` | [docs/05](./docs/05-AI-REVIEW-AND-LLM-ORCHESTRATOR.md) |
| A new Git host (e.g. Gitea / Forgejo) | Implement `GitHostAdapter` in `packages/git-hosts/src/` | [docs/09](./docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md) |
| A new Pre-Merge Check | Add evaluator to `packages/core/src/preMergeChecks.ts` | [docs/07](./docs/07-PRE-MERGE-CHECKS-AND-FINISHING.md) |
| A new Triage signal or scoring rule | Update pure scorer in `packages/core/src/triage.ts` + unit tests | [docs/08](./docs/08-TRIAGE-LEARNINGS-AND-CONFIG.md) |
| A new ChatOps / Issue tracker integration | Implement adapter in `packages/integrations/src/` | [docs/09](./docs/09-GIT-HOST-AND-INTEGRATION-SPEC.md) |
| A new MCP tool for coding agents | Add tool handler in `apps/mcp/src/tools/` | [docs/11](./docs/11-CLI-IDE-AND-MCP-SERVER-SPEC.md) |
| A new Web UI view or API route | Add Next.js page/route in `apps/web/src/app/` using `@mergeguard/*` | [docs/10](./docs/10-WEB-APP-API-AND-UX-SPEC.md) |

---

## 6. Hard System Invariants

1. **Zero `422` Line Errors:** Every inline comment coordinate must exist in `validRightLines`; unanchored findings salvage into the Walkthrough comment.
2. **Zero Unsandboxed Host Execution:** Reviewed PR repository code (`postinstall`, custom JS lint plugins, Makefiles) never runs on the host process.
3. **Zero Secret Leaks:** `redactSecrets()` runs on every outbound context package (Cloud APIs, Agent CLIs, and Normal-Chat Prompt Packs).
4. **Zero Dialect Lock-In:** All SQL repositories implement `StorageRepository` using Node-generated ISO-8601 UTC timestamps (`node:sqlite` locally, PostgreSQL in Phase 8).
5. **Offline 100% Testable:** Every feature must pass offline tests using `MockLlmProvider`, `node:test`, and temp SQLite files.
