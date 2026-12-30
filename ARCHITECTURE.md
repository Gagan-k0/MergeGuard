# MergeGuard — Master System Architecture

This document defines the executive technical architecture of **MergeGuard**. Every subsystem below is 100% open source (`Apache-2.0`) and engineered to run **with zero mandatory paid API keys** while scaling seamlessly to full organization-wide GitHub/GitLab automation.

---

## 1. Core Architectural Pillars

1. **Deterministic Analysis Before AI Tokens:**
   - Parse exact unified diff hunks and right-side line maps first (`packages/core/diff`).
   - Execute deterministic static analyzers, secret scanners, OSV dependency/lockfile checks, and `ast-grep` rules before invoking any AI model (`packages/tools`).
   - Classify PR workflow states (`blocked_by_ci`, `waiting_on_author`, `ready_to_merge`, `awaiting_review`) and baseline `P0`–`P3` priorities deterministically (`packages/core/triage`).
2. **Zero-API-Key & Normal-Chat Connected AI Architecture ("Bring Your Own Chat or Local Model"):**
   - Unlike SaaS tools locked behind paid keys, MergeGuard decouples **Context Assembly + Validation + Publishing** from **AI Inference** via a clean `AiInferenceEngine` port:
     - **Interactive Chat / MCP Bridge (`ChatBridgeProvider`):** Connects straight into the user's active AI chat session (Antigravity, Claude, ChatGPT, Gemini, Cursor). MergeGuard packs context -> chat assistant generates the structured review -> MergeGuard validates lines and publishes!
     - **Installed Agent CLI Bridge (`AgentCliProvider`):** Detects and invokes locally installed authenticated coding CLIs (`claude`, `codex`, `gemini`, `opencode`) via `execFile`.
     - **Local Open-Source Inference (`Ollama` / `LM Studio` / `vLLM`):** Zero-cost local execution with zero data leaving the machine.
     - **Optional Cloud API Keys:** Gemini, OpenAI, Anthropic, or OpenRouter when running headless cloud bots.
3. **1:1 Context Engineering (Live Code Graph + Semantic Index + Team Memory + External MCP):**
   - Builds an AST symbol/import/call-site graph (`packages/context`) so modifying a function pulls its callers, types, and unit tests.
   - Blends local hybrid BM25 + vector search over docs/knowledge repos, active **Learnings**, repo rules (`.mergeguard.yaml`, `AGENTS.md`), linked **Jira/Linear/GitHub** tickets, and optional external MCP docs.
4. **Enterprise Security & Governance Included Free:**
   - Attack-surface delta mapping, taint/exploitability analysis, supply-chain lockfile advisories, blocking Pre-Merge Check Runs, **Reverse Tunnel** for private networks without inbound ports, **OIDC/SAML SSO + Custom RBAC**, immutable **Audit Logs**, and **Metrics API + CSV Exports**.
5. **Local-First & Zero-Friction Offline Mode:**
   - Runs natively on Node 24 (`node:sqlite` + native `.ts` execution), ships with realistic seeded demo data, and passes 100% of CI/unit tests offline via `MockLlmProvider`.

---

## 2. High-Level System Topology

```mermaid
flowchart TB
  subgraph External["External Platforms, Chat and Tools"]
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
    MCP["apps/mcp (Bidirectional MCP Server for Normal Chat & Coding Agents)"]
  end

  subgraph Packages["Shared Domain Packages"]
    CORE["packages/core (Diff, Triage, Config, Pre-Merge Gates, Review Pipeline)"]
    CTX["packages/context (AST Code Graph, Semantic Index, 1:1 Budgeter, Slop Detector)"]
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

## 3. Invariants That Guarantee Production Quality

1. **Zero `422` Line Errors:** Every inline comment line number is verified against `validRightLines` parsed from the PR's unified diff; unanchored comments automatically salvage into the Walkthrough summary.
2. **Zero Prompt Injection Privilege Escalation:** Untrusted diff/PR text is strictly wrapped in `<untrusted_*>` delimiters, validated against strict JSON schemas, and never granted shell execution permissions.
3. **Zero Unsandboxed Host Execution:** Reviewed repository scripts (`postinstall`, custom ESLint JS plugins, Makefiles) are never executed inside the MergeGuard host process.
4. **Zero Secret Leaks:** Every outbound AI context package (including Prompt Packs sent to normal chat!) runs through `redactSecrets()` first, replacing detected tokens/keys with `[REDACTED_SECRET]`.
5. **Zero Duplicate Bot Spam:** Walkthrough comments upsert a single comment keyed by `<!-- mergeguard:walkthrough -->`; bot self-events are filtered out to prevent infinite comment loops.
