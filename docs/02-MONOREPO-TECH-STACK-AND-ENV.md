# 02 — Monorepo Structure, Tech Stack & Architecture Decision Records

## 1. Monorepo Package Layout (`MergeGuard/`)

```text
MergeGuard/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                      # Docs check + Node 24 test, typecheck, lint, web build, vscode compile
│   │   ├── pr-hygiene.yml              # Conventional Commit PR title enforcement
│   │   └── release.yml                 # Tag-based GitHub Release publisher
│   ├── CODEOWNERS
│   ├── dependabot.yml
│   ├── labels.json
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── .env.example
├── .gitattributes
├── .gitignore
├── AGENTS.md
├── ARCHITECTURE.md
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE                             # Apache-2.0
├── NOTICE
├── README.md
├── ROADMAP.md
├── SECURITY.md
├── package.json                        # npm workspaces: ["packages/*", "apps/*"]
├── tsconfig.base.json
├── scripts/
│   └── check-docs.mjs                  # Zero-dependency link/Mermaid/secret integrity script
├── data/                               # git-ignored; holds mergeguard.sqlite
├── deploy/                             # Phase 8 Docker Compose (web, worker, sandbox, postgres)
├── evals/                              # Phase 8 AI precision/recall benchmark dataset & runner
├── packages/
│   ├── core/                           # @mergeguard/core
│   ├── context/                        # @mergeguard/context
│   ├── tools/                          # @mergeguard/tools
│   ├── llm/                            # @mergeguard/llm
│   ├── db/                             # @mergeguard/db
│   ├── git-hosts/                      # @mergeguard/git-hosts
│   └── integrations/                   # @mergeguard/integrations
└── apps/
    ├── web/                            # @mergeguard/web (Next.js App Router)
    ├── cli/                            # @mergeguard/cli (CLI + worker + tunnel + init wizard)
    ├── vscode-ext/                     # VS Code / Cursor / Windsurf / Antigravity extension
    └── mcp/                            # @mergeguard/mcp (Bidirectional MCP Server)
```

---

## 2. Package Dependency DAG (Strictly Acyclic!)

```mermaid
flowchart BT
  CORE["@mergeguard/core"]
  LLM["@mergeguard/llm"] --> CORE
  TOOLS["@mergeguard/tools"] --> CORE
  CTX["@mergeguard/context"] --> CORE
  DB["@mergeguard/db"] --> CORE
  GIT["@mergeguard/git-hosts"] --> CORE
  INT["@mergeguard/integrations"] --> CORE

  WEB["apps/web"] --> CORE
  WEB --> DB
  WEB --> LLM
  WEB --> CTX
  WEB --> TOOLS
  WEB --> GIT
  WEB --> INT

  CLI["apps/cli"] --> CORE
  CLI --> DB
  CLI --> LLM
  CLI --> CTX
  CLI --> TOOLS
  CLI --> GIT
  CLI --> INT

  MCP["apps/mcp"] --> CORE
  MCP --> DB
  MCP --> CTX
  MCP --> TOOLS
  MCP --> GIT

  IDE["apps/vscode-ext"] --> CORE
```

> **Invariant:** `packages/core` is strictly pure and leaf-level (zero dependency on HTTP, DB, or LLM providers).

---

## 3. Verified Runtime & Stack

Verified on `Windows` (`Node v24.16.0`, `npm 11.13.0`, `git 2.51.0.windows.1`):

| Layer | Technology | Rationale |
|---|---|---|
| **Runtime** | Node.js `v24+` (`v24.16.0` verified) | Native `.ts` execution (`strip`), `node:sqlite`, `node:test`, `node:crypto`, `fetch` |
| **Language** | TypeScript (strict, erasable syntax) | Runs directly via `node --test` with zero pre-build; strict compile checks |
| **Web & API** | Next.js (App Router, `--src-dir`, Tailwind CSS, ESLint) | SSR console, REST & SSE APIs, webhook endpoints, optional Team Auth/RBAC |
| **Embedded DB** | `node:sqlite` (`DatabaseSync`) | Built into Node 24; zero Windows C++ build errors (`serverExternalPackages: ["node:sqlite"]`) |
| **Enterprise DB** | PostgreSQL adapter (Phase 8) | Implements same `StorageRepository` interface for multi-replica deployments |
| **AST & Graph** | TypeScript Compiler API + tree/pattern extractors | Fast cross-file symbol & call graph with zero fragile native bindings |
| **Diagrams** | Mermaid.js (PR markdown + client viewer) | Renders in GitHub/GitLab PR comments and `/reviews/[prId]` |
| **IDE Ext** | VS Code Extension API + `esbuild` | Cross-compatible across VS Code, Cursor, Windsurf, Antigravity |
| **MCP** | JSON-RPC 2.0 stdio / HTTP-SSE (`apps/mcp`) | Lets any normal AI chat assistant read AND submit MergeGuard reviews |

---

## 4. Architecture Decision Records (ADRs)

### ADR-001: Native `node:sqlite` (`DatabaseSync`) Over `better-sqlite3`
Avoids native C++ compilation failures on Windows/macOS/Linux while supporting WAL mode, transactions, and atomic job claiming behind `StorageRepository`.

### ADR-002: SQLite-Backed Job Queue Instead of Mandatory Redis
Webhooks return `202` in `<200ms` using `BEGIN IMMEDIATE` SQLite claiming, retries with exponential backoff, and stale-lock recovery—zero Redis install needed locally.

### ADR-003: Erasable TypeScript Syntax Across All `packages/*` & `apps/*`
- **Node 24 Verification:** Verified on `Node v24.16.0` (`process.features.typescript === "strip"`): symlinked npm workspace packages (`packages/*/src/index.ts`) execute natively via `node --test` with zero pre-build step when internal relative imports end in `.ts`.
- **Rule:** Ban TS `enum`, `namespace`, and constructor parameter properties; always use `import type` and `as const` union arrays. Enforce via convention & ESLint (keep `tsconfig.base.json` compatible with TS `5.7+` by setting `"allowImportingTsExtensions": true`, `"noEmit": true`, `"moduleResolution": "bundler"` without requiring TS `5.8`-only `"erasableSyntaxOnly"`).

### ADR-004: Zero-SDK-Bloat Multi-Provider & Zero-Key AI Bridge (`packages/llm`)
Instead of coupling to a single paid SaaS API SDK, MergeGuard implements a clean `AiInferenceEngine` supporting **5 execution modes**:
1. **Chat Bridge (`chat_bridge`)** — Connects to normal AI chat via MCP (`apps/mcp`) or 1-click Prompt-Pack Relay in Web/CLI (`awaiting_external_ai` -> `mergeguard apply-review`).
2. **Installed Agent CLI (`agent_cli`)** — Safely spawns user-authenticated local coding CLIs (`claude`, `codex`, `gemini`, `opencode`) via `execFile` (`shell: false`).
3. **Local Open Models (`ollama` / `lmstudio` / `openai_compatible`)** — Auto-probes `localhost:11434` for zero-cost offline inference.
4. **Optional Cloud API Keys (`gemini` / `openai` / `anthropic`)** — Native `fetch` adapters when running unattended cloud webhooks.
5. **Deterministic Mock (`mock`)** — Instant offline testing and demo walkthroughs.

### ADR-005: Strict Unified-Diff Right-Side Line Validation
Parses `@@ ... @@` hunks into `validRightLines` sets per file before AI review, injects numbered lines (`+ 42: ...`), validates returned line offsets, and salvages unanchored findings into the Walkthrough summary so zero `422` errors drop findings.

### ADR-006: Free & Open-Source Governance + Optional Team RBAC/SSO
Local single-user mode boots with **zero login friction** (`MERGEGUARD_AUTH_MODE=local`). Teams/enterprises enable `MERGEGUARD_AUTH_MODE=oidc` (or GitHub OAuth) to unlock RBAC roles (`org_admin`, `maintainer`, `reviewer`, `viewer`), immutable `audit_logs`, and `mg_` API keys—all 100% Apache-2.0 with zero paywalls.

### ADR-007: Built-In Reverse Tunnel (`mergeguard tunnel`)
Allows private servers or laptops behind NAT/firewalls to receive real-time GitHub webhooks without opening public firewall ports, forwarding raw headers + UTF-8 body intact so `X-Hub-Signature-256` verification succeeds locally.
