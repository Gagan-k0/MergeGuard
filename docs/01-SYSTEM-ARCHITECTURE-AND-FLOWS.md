# 01 — System Architecture & 10 End-to-End Execution Flows

This document defines how every subsystem in **MergeGuard** collaborates across cloud webhooks, **zero-API-key normal chat bridges**, local CLI/IDE workflows, security audits, and enterprise governance.

---

## 1. End-to-End Execution Flows

### Flow 1 — Automated Pull Request Review (Webhook / Sync -> Worker -> GitHost)

```mermaid
sequenceDiagram
  autonumber
  participant GH as Git Host (GitHub/GitLab/BB/Azure)
  participant WH as Webhook API (apps/web)
  participant DB as SQLite/Postgres (packages/db)
  participant WK as Async Worker (apps/cli worker)
  participant CTX as Code Graph & Context (packages/context+core)
  participant TLS as Static Tools, OSV & ast-grep (packages/tools)
  participant AI as AI Inference Router (Zero-Key or Cloud LLM)

  GH->>WH: POST /api/webhooks/github (pull_request opened/synchronize)
  WH->>WH: Verify X-Hub-Signature-256 (crypto.timingSafeEqual)
  WH->>DB: Deduplicate delivery ID & update PR triage state
  WH->>DB: Enqueue pr_review job
  WH-->>GH: 202 Accepted (<200ms)

  WK->>DB: Atomic claim next pending job
  WK->>GH: Check commit ancestry (compare lastReviewedSha...headSha for rebase/incremental delta)
  WK->>GH: Fetch PR diff (or paginated files on 406), config hierarchy, AGENTS.md, linked issue
  WK->>CTX: Build/update AST Code Graph (1-2 hop callers/tests) & Attack Surface delta
  par Deterministic Security & Policy Analysis
    WK->>TLS: Run secret scan, OSV supply-chain check, ast-grep, linters -> SARIF
    WK->>CTX: Compute AI Slop score & evaluate Pre-Merge Checks
  end
  WK->>AI: Dynamic Planner + Stage 1 (Walkthrough, Cohorts, Mermaid, Effort, Risk, Attack Surface)
  WK->>AI: Stage 2 Generator (Line-by-Line Findings, suggestions, AI Agent Handoff Prompts)
  WK->>AI: Stage 3 Independent Critic Verifier (Audit symbols, rules, confidence >= 0.70)
  WK->>WK: Validate line offsets, deduplicate via comment fingerprints & auto-resolve fixed threads
  WK->>DB: Save review_runs, review_comments, pre_merge_check_results, audit_log
  WK->>GH: Upsert Walkthrough + Batch inline suggestions + Auto-resolve old threads + Check Runs
```

---

### Flow 2 — Zero-API-Key "Normal Chat" AI Bridge (MCP + Prompt-Pack Relay)

This flow lets any developer run full MergeGuard reviews using the **normal AI chat they are already talking in** (Antigravity, Claude, ChatGPT, Gemini, Cursor) with **zero paid API keys**:

```mermaid
sequenceDiagram
  autonumber
  participant DEV as Developer in Normal Chat (e.g. Antigravity)
  participant MCP as MergeGuard MCP or Web Chat Relay
  participant CTX as Context Engine & Static Tools
  participant DB as SQLite/Postgres
  participant GH as GitHub PR (optional)

  DEV->>MCP: Trigger Review in Chat-Bridge mode (CLI, Web UI, or MCP tool)
  MCP->>CTX: Parse diff, run Code Graph + static/OSV/ast-grep scans, redact secrets
  MCP->>DB: Save review_run (status=awaiting_external_ai) + Prompt Pack
  alt Connected via MCP (Antigravity / Claude Desktop / Cursor)
    DEV->>MCP: "Review pending MergeGuard PRs" -> chat invokes mergeguard_claim_pending_review
    MCP-->>DEV: Returns bounded, redacted Context + JSON Output Contract
    DEV->>DEV: Chat AI performs deep code review inside normal conversation
    DEV->>MCP: Chat invokes mergeguard_submit_review_result(structuredJson)
  else Manual Copy/Paste Relay (Any Free Browser Chat)
    MCP-->>DEV: Displays 1-click Copy Prompt Pack in Web UI or CLI --prompt-only
    DEV->>DEV: Pastes into free chat -> copies JSON/Markdown response -> pastes back
  end
  MCP->>MCP: Validate line numbers against diff hunks + merge with SARIF findings
  MCP->>DB: Save completed review_run & inline review_comments
  opt GitHub repo connected
    MCP->>GH: Post Walkthrough + Inline Suggestions + Check Runs automatically
  end
```

---

### Flow 3 — Interactive PR Chat & Finishing Touches (`@mergeguard`)

```mermaid
sequenceDiagram
  autonumber
  participant DEV as Developer on PR
  participant GH as Git Host
  participant WH as Webhook API
  participant WK as Async Worker
  participant CORE as Command & Finishing Router
  participant AI as AI Inference Router
  participant DB as Database (Learnings & Audit)

  DEV->>GH: Comments "@mergeguard generate unit tests" or checks a Walkthrough box
  GH->>WH: issue_comment (created/edited) or pull_request_review_comment (created)
  WH->>WH: Ignore bot self-comments unless newly checked Walkthrough action box
  WH->>DB: Enqueue chat_reply job
  WH-->>GH: 202 Accepted

  WK->>CORE: Parse command vs conversational feedback
  alt Deterministic Command (review / full review / pause / resume / resolve / configuration)
    CORE->>GH: Execute action or enqueue review
  else Finishing Touch (generate unit tests / docstrings / simplify / fix unresolved / resolve conflict / diagnose ci)
    CORE->>GH: Fetch file context, test framework patterns, conflict markers, or failed CI logs
    CORE->>AI: Generate patch, tests, conflict resolution, or CI root-cause analysis
    CORE->>GH: Post thread reply with ready-to-apply code block
  else Directive Team Feedback ("Always use Result<T> instead of throwing")
    CORE->>AI: Answer developer & run extractLearningFromReply()
    CORE->>DB: Persist learning (repo or org scope) + audit_log
    CORE->>GH: Reply confirming learning saved
  end
```

---

### Flow 4 — Cross-Repo PR Triage Queue & External-Evidence Gate

```mermaid
flowchart TD
  IN["PR Event / Manual Sync / Demo Seed"] --> OBS["Extract Observable Signals (CI, Draft, Mergeable, Reviews, Diff, Labels, Issue, Blockers)"]
  OBS --> WF["Deterministic Workflow Classifier"]
  WF -->|"CI failed"| S1["blocked_by_ci (Author: fix failing CI)"]
  WF -->|"Draft"| S2["waiting_on_author (Author: mark ready)"]
  WF -->|"Merge conflict"| S3["waiting_on_author (Author: resolve conflicts)"]
  WF -->|"Changes requested"| S4["waiting_on_author (Author: address feedback)"]
  WF -->|"Approved + CI pass + Clean"| S5["ready_to_merge (Merge PR)"]
  WF -->|"Fallback"| S6["awaiting_review (Reviewer: review PR)"]

  OBS --> SC["Explainable Numeric Scorer (0-100)"]
  SC -->|"score >= 80"| GATE{"Linked issue urgent or high?"}
  GATE -->|"Yes"| P0["Auto Priority: P0"]
  GATE -->|"No"| P1CAP["Capped to P1 (External-Evidence Gate)"]
  SC -->|"55-79"| P1["Auto Priority: P1"]
  SC -->|"30-54"| P2["Auto Priority: P2"]
  SC -->|"< 30"| P3["Auto Priority: P3"]

  P0 --> OVR{"Manual Override?"}
  P1CAP --> OVR
  P1 --> OVR
  P2 --> OVR
  P3 --> OVR
  OVR -->|"Yes"| FIN["Effective Priority = Manual Override (Preserves Auto Score & Reasoning)"]
  OVR -->|"No"| FIN2["Effective Priority = Auto Priority + Transparent Reasoning Factors"]
```

---

### Flow 5 — Live Structural Code Graph, External MCP Context & 1:1 Budgeter

```mermaid
flowchart LR
  DIFF["Changed Files in PR"] --> AST["AST Symbol & Import Parser"]
  AST -->|"Modified Symbols"| GRAPH["Structural Code Graph (1-2 hop callers, callees, tests)"]
  DIFF --> ATK["Attack Surface Delta Extractor (routes, auth, DB sinks)"]
  DIFF --> SEM["Hybrid Semantic Index (BM25 + optional vectors)"]
  DIFF --> HIST["Prior PRs & Active Learnings"]
  DIFF --> ISS["Linked Jira / Linear / GitHub Issues"]
  EXTMCP["External MCP Servers (Confluence, Notion, Internal Docs)"] --> BUD
  GRAPH --> BUD["1:1 Context Budgeter & Secret Redactor"]
  ATK --> BUD
  SEM --> BUD
  HIST --> BUD
  ISS --> BUD
  RULES["4-Tier Config + AGENTS.md + CLAUDE.md"] --> BUD
  BUD -->|"Redacted, Bounded Context Package"| PIPE["Review & Pre-Merge Pipeline"]
```

---

### Flow 6 — Pre-Merge Checks & Merge-Blocking Security Gate

1. Triggered on `pull_request` (`opened`, `synchronize`, `edited`) or `mergeguard checks`.
2. Evaluates built-in gates (`pr_title_desc`, `docstring_coverage`, `linked_issue_scope`), `security_gate` (blocks if open `critical`/`high` security findings exist), and custom natural-language policies from `.mergeguard.yaml` + `.mergeguard/pre-merge-checks/*.yaml`.
3. Publishes GitHub Check Runs (`success`, `neutral` in warning mode, or `failure` in error mode).

---

### Flow 7 — Local Developer CLI & IDE Pre-Push Loop

1. Developer runs `mergeguard review --agent` (or triggers IDE *"MergeGuard: Review Uncommitted Changes"*).
2. Local git diff (`--staged` / `--uncommitted` / `--base main`) feeds through local Code Graph + static tools + configured AI engine (Ollama, Agent CLI, Chat Bridge, or API key).
3. IDE displays inline squigglies, TreeView findings, and 1-click *"Fix with AI suggestion"* CodeActions; CLI prints compact agent-ready diagnostics.

---

### Flow 8 — Scheduled Engineering Reports & ChatOps Delivery

1. Worker cron loop evaluates `report_schedules` due now.
2. Queries triage queue, review velocity, findings by tool/severity, Knowledge Base learning coverage, and merge times.
3. Generates formatted report (via configured AI or deterministic template offline), saves to `generated_reports`, and delivers to Slack, Discord, Microsoft Teams, or Email.

---

### Flow 9 — Agentic Security Scan & Supply-Chain Protection

1. Triggered on PR lockfile edits, `/security` dashboard click, `mergeguard security-scan`, or weekly schedule.
2. Runs **OSV supply-chain advisory scan** + suspicious `postinstall`/lifecycle script detector on lockfiles, plus `ast-grep` security packs, secret scanning, and multi-file taint tracing (`source -> sanitizer -> sink`) with CWE & exploitability analysis.

---

### Flow 10 — Self-Hosted Reverse Tunnel (Zero Inbound Firewall Ports)

```mermaid
sequenceDiagram
  autonumber
  participant GH as GitHub / GitHub Enterprise
  participant RELAY as Outbound Tunnel Relay (or Smee/CF Tunnel)
  participant TUN as mergeguard tunnel (Private Network / Laptop)
  participant WEB as Local MergeGuard Web (localhost:3000)

  TUN->>RELAY: Establish outbound authenticated WSS/SSE tunnel
  GH->>RELAY: Deliver signed webhook (HTTPS POST)
  RELAY-->>TUN: Forward raw headers + raw UTF-8 body
  TUN->>WEB: Local POST http://127.0.0.1:3000/api/webhooks/github
  WEB->>WEB: Verify original X-Hub-Signature-256 -> enqueue job
  WEB-->>TUN: 202 Accepted
  TUN-->>RELAY: Relay 202 back to GitHub
```

---

### Flow 11 — Issue Planner & Coding Agent Self-Healing Loop

```mermaid
flowchart LR
  ISS["GitHub / Jira / Linear Issue"] --> PLAN["Issue Planner (@mergeguard plan)"]
  PLAN -->|"Code Graph + Rules -> Phased Plan"| EDIT["Plan Editor (/plans or Issue Comments)"]
  EDIT -->|"Agent Prompt"| AGENT["Coding Agent (Antigravity, Claude, Codex, Cursor)"]
  AGENT -->|"Edits Files"| LOOP["mergeguard review --agent (Skill / Hook)"]
  LOOP -->|"Actionable aiAgentPrompt + Suggestions"| AGENT
  LOOP -->|"0 Critical/High Issues"| PR["Clean PR Opened for Human Review"]
```
