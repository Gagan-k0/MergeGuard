# 13 — Principal Engineer Implementation Playbook (Phase 0 -> Phase 8)

Execute phases **strictly sequentially** inside `C:\Users\lenovo\Desktop\reverse engener\MergeGuard`.
Never advance to the next phase until the current phase's verification gate passes 100%.

> **Windows PowerShell 5.1 Reminder:** Separate chained commands with `;` (not `&&`) and verify `$LASTEXITCODE -eq 0`.
> **GitHub Repository Management (`Gagan-k0/MergeGuard`):** Build each phase on a branch (`feat/phase-X-...`) with Conventional Commits, run all gates locally, and merge cleanly to `main`. Never `git push` without user confirmation.

---

## Phase 0 — Monorepo Foundation, Open-Source Hygiene & GitHub CI

1. Create root files:
   - `package.json` (`"workspaces": ["packages/*", "apps/*"]`, scripts: `dev`, `build`, `worker`, `tunnel`, `mcp`, `"test": "npm test --workspaces --if-present"`, `typecheck`).
   - `tsconfig.base.json` (`strict: true`, `noEmit: true`, `allowImportingTsExtensions: true`, `module: "ESNext"`, `moduleResolution: "bundler"`, `target: "ES2023"`). Note: internal relative imports inside `.ts` files MUST use explicit `.ts` extensions (`from "./ids.ts"`) so Node 24 native ESM executes workspace `.ts` exports directly with zero pre-build.
   - `.gitignore` (ignore `node_modules/`, `.next/`, `out/`, `dist/`, `.env*` except `!.env.example`, `*.pem`, `data/`, `*.sqlite*`, `*.vsix`).
   - `.env.example` documenting all Zero-Key, Cloud LLM, Git Host, Auth/RBAC, Tracker, and ChatOps variables.
   - `.github/workflows/ci.yml` executing `npm ci`, `npm run typecheck`, `npm test`, `npm --workspace=apps/web run lint`, `npm run build`, and `npm --workspace=apps/vscode-ext run compile` on Node 24.
2. **Phase 0 Gate:** `node -v` (`v24.16.0`) and `node -e "import('node:sqlite').then(m => console.log(typeof m.DatabaseSync))"` -> `function`.

---

## Phase 1 — `@mergeguard/core`, `@mergeguard/db`, Triage & 4-Layer Config

1. **`packages/core`:**
   - `src/ids.ts` & `src/types.ts` (implement exact canonical types & URL-safe `makeRepoId`/`makePrId` from [16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./16-CANONICAL-CONTRACTS-AND-SCHEMAS.md); erasable TS syntax only).
   - `src/diff.ts` (`parseUnifiedDiff`, `isValidCommentTarget`, `formatNumberedDiff`, `chunkDiffFiles`).
   - `src/triage.ts` (Workflow state classifier, `P0`–`P3` scoring, External-Evidence Gate, manual override).
   - `src/rules.ts` (4-layer enterprise config hierarchy, `.mergeguard.yaml`, `.coderabbit.yaml` compatibility import, `.mergeguard/pre-merge-checks/*.yaml`, `AGENTS.md`/`CLAUDE.md`/`.cursorrules` discovery, glob `path_filters`).
   - `tests/diff.test.ts`, `tests/triage.test.ts`, `tests/rules.test.ts`.
2. **`packages/db`:**
   - `src/client.ts` (`resolveDbPath()`, `DatabaseSync`, WAL + foreign_keys + busy_timeout, migration runner `001_initial.sql` covering all 22 tables incl. `coding_plans`, `chat_relay_sessions`, `users`, `api_keys`, `audit_logs`, `worker_heartbeats`, implementing `StorageRepository` with JS ISO-8601 timestamps).
   - `src/seed.ts` (4 repos, 9 demo PRs across all states/priorities + External Gate demo, 3 review runs + comments across buckets + walkthroughs + Mermaid diagrams, 2 sample coding plans, 4 learnings, sample pre-merge checks, audit logs, and report).
   - Repositories: `prs.ts`, `repos.ts`, `plans.ts`, `reviews.ts`, `relay.ts`, `learnings.ts`, `graph.ts`, `security.ts`, `reports.ts`, `audit.ts`, `users.ts`, `queue.ts`.
   - `tests/db.test.ts` (isolated temp SQLite file tests).

**Phase 1 Gate:** `node --test packages/core/tests/*.test.ts packages/db/tests/*.test.ts` passes 100%; `npx tsc --noEmit` passes.

---

## Phase 2 — `@mergeguard/context`, `@mergeguard/llm` (Zero-Key + Cloud) & Review Engine

1. **`packages/llm`:**
   - Implement all 5 inference engines: `ChatBridgeProvider` (Prompt-Pack generator + response validator), `AgentCliProvider` (`claude`, `codex`, `gemini`, `opencode`), `OllamaProvider` / `OpenAiCompatibleProvider`, Cloud providers (`GeminiProvider`, `OpenAiProvider`, `AnthropicProvider`), and `MockLlmProvider`.
   - `resolveDefaultBackend()` auto-detection (never crashes when no API key is set!).
   - `redactSecrets()`, `<untrusted_*>` XML prompt injection wrappers, `parseStructuredJson()`.
   - `tests/llm.test.ts` (mocked `fetch`, mocked `execFile`, `ChatBridge` prompt-pack + apply tests, `redactSecrets()` tests).
2. **`packages/context`:**
   - `src/graph.ts` (TS Compiler AST symbol/import/call graph + test linker + 1–2 hop `queryImpactedContext`).
   - `src/attackSurface.ts` (HTTP routes, auth boundaries, DB/exec sinks -> `AttackSurfaceDelta`).
   - `src/semantic.ts` (offline BM25 + optional vector RRF indexer across code, docs & knowledge repos).
   - `src/slop.ts` (AI slop & bloat scorer).
   - `src/budgeter.ts` (1:1 context assembler respecting token budget + redaction).
   - `tests/context.test.ts`.
3. **Orchestrators in `packages/core`:**
   - `src/planner.ts` & `src/critic.ts` (Dynamic Review Planner + Stage 3 Independent Critic Verifier filtering hallucinations, rule contradictions & duplicates).
   - `src/reviewPipeline.ts` (Planner + Stage 1 Walkthrough/Cohorts/Mermaid/Effort/Risk/Attack Surface + Stage 2 Line Findings + Stage 3 Critic + `aiAgentPrompt` + rebase/incremental delta + auto-resolve fixed threads + Chat Bridge pause/resume).
   - `src/chatEngine.ts` (`@mergeguard` commands + Walkthrough checkbox dispatcher + Q&A + `extractLearningFromReply`).
   - `tests/pipeline.test.ts` (covers Planner, Critic dropping hallucinated symbols, rebase fallback & dedup).

**Phase 2 Gate:** All tests in `packages/core`, `packages/db`, `packages/llm`, `packages/context` pass; `typecheck` passes.

---

## Phase 3 — `@mergeguard/tools` (50+ Analyzers, `ast-grep`, OSV, Pre-Merge Gates & Security)

1. **`packages/tools`:**
   - Built-in secret/PII detector, dangerous sink scanner, and **OSV Supply-Chain & Lockfile Guard**.
   - `ast-grep` runner (`sg scan --json`, custom `rule_dirs` / `util_dirs`, replacement -> `suggestionCode`).
   - 50+ tool registry + SARIF v2.1.0 normalizer with safe `execFile` execution and graceful skip when optional binaries aren't installed.
   - `src/dedupe.ts` (merge SARIF findings with AI comments).
   - `tests/tools.test.ts`.
2. **Pre-Merge Gates, Security Scan & CI Diagnosis (`packages/core`):**
   - `src/preMergeChecks.ts` (`pr_title_desc`, `docstring_coverage`, `linked_issue_scope`, `security_gate`, `custom_checks`).
   - `src/securityScan.ts` (multi-file taint + static + AI exploitability audit).
   - `src/ciDiagnosis.ts` & `src/conflictAssistant.ts`.
   - `tests/preMerge.test.ts`.

**Phase 3 Gate:** `node --test packages/*/tests/*.test.ts` passes 100%; `typecheck` passes.

---

## Phase 4 — `@mergeguard/git-hosts` (GitHub App, Webhooks, Reverse Tunnel) & Worker

1. **`packages/git-hosts`:**
   - `GitHostAdapter` interface (`src/types.ts`).
   - `src/github/auth.ts` (`RS256` App JWT via `node:crypto`, cached installation token, `verifyWebhookSignature` with `crypto.timingSafeEqual`).
   - `src/github/client.ts` (App or PAT sync, `compareCommits` rebase/ancestor check, PR diff with `406` paginated fallback, files, failed Actions logs, Check Runs, GraphQL `resolveReviewThread`, `GITHUB_API_URL` GHES support).
   - `src/github/publisher.ts` (idempotent `<!-- mergeguard:walkthrough -->`, multi-line `start_line`/`line` batch review + ```` ```suggestion ```` with `422` fallback, replies).
   - `src/tunnel.ts` (Reverse Tunnel client preserving raw headers & UTF-8 bytes).
   - `tests/github.test.ts` & `tests/tunnel.test.ts`.
2. **Worker (`apps/cli/src/worker.ts`):**
   - Consumes `pr_review`, `chat_reply`, `repo_sync`, `security_scan`, `scheduled_report`; supports `--once`.

**Phase 4 Gate:** All package + worker + tunnel tests pass offline.

---

## Phase 5 — `apps/web` (Full Console, No-Key Chat Relay UI, RBAC, Audit & Metrics API)

1. Scaffold `apps/web` non-interactively (**omit `--reset-preferences`**):
   ```powershell
   npx --yes create-next-app@latest apps/web --typescript --app --src-dir --tailwind --eslint --import-alias "@/*" --use-npm --no-agent-feedback --yes
   ```
2. Configure `apps/web/next.config.ts` (`serverExternalPackages: ["node:sqlite"]`, `transpilePackages` for `@mergeguard/*`).
3. Implement all API Route Handlers (`/api/*`, `/api/v1/metrics`, `/api/v1/learnings`, `/api/local-review`, `/api/relays/pending`, `/api/setup/status`, `/api/setup/test`, `/api/reviews/[runId]/submit-relay`, `/api/webhooks/github`) + optional OIDC/RBAC middleware (`MERGEGUARD_AUTH_MODE=local|oidc`).
4. Implement all Web UI routes (`/`, `/reviews/[prId]`, `/plans`, `/repos`, `/learnings`, `/security`, `/analytics`, `/audit`, `/settings`, `/setup`) with Mermaid diagram viewer, Change-Stack & Comment Bucket tabs, Plan Editor, and No-Key Chat Relay tab.

**Phase 5 Gate:** `npm run typecheck`, `npm --workspace=apps/web run lint`, and `npm --workspace=apps/web run build` pass cleanly; live server HTTP smoke checks return `200`.

---

## Phase 6 — `apps/cli`, Coding Agent Skills, `apps/vscode-ext` & Bidirectional `apps/mcp`

1. **`apps/cli`:** Implement `init`, `skills install`, `plan`, `review` (`--staged`, `--base`, `--agent`, `--prompt-only`, `--json`), `apply-review`, `triage`, `checks`, `security-scan`, `config validate`, `tunnel`, `worker`, plus `apps/cli/skills/mergeguard-review/SKILL.md`.
2. **`apps/vscode-ext`:** TreeView, `DiagnosticCollection`, *"Fix with AI suggestion"* & *"Export Prompt Pack"* actions, `esbuild` bundle to `out/extension.js`.
3. **`apps/mcp`:** Stdio/SSE MCP server exposing all **25 bidirectional tools** (including `mergeguard_list_pending_relays`, `mergeguard_prepare_pr_review`, `mergeguard_claim_relay_prompt`, `mergeguard_submit_relay_result`, `mergeguard_create_coding_plan`, `mergeguard_triage_issue`, `mergeguard_create_code_task`).

**Phase 6 Gate:** CLI tests pass, VS Code `compile` succeeds, MCP JSON-RPC tool tests (including Chat-Bridge roundtrip!) pass 100%.

---

## Phase 7 — Multi-Host & Ecosystem Integrations (`git-hosts` + `integrations`)

1. Implement **GitLab**, **Bitbucket**, and **Azure DevOps** `GitHostAdapter`s.
2. Implement **Jira** & **Linear** adapters (fetch context + create issue from comment) + external MCP context client (`knowledge_base.mcp_servers`) + optional `web_search` lookup.
3. Implement **Slack** (interactive Bot + `/api/webhooks/slack` + alerts), **Discord**, **Microsoft Teams**, and **Email SMTP** notifiers + scheduled cron reports.

**Phase 7 Gate:** Mocked adapter tests for GitLab, Bitbucket, Azure, Jira, Linear, Slack, Discord, Teams, and external MCP pass 100%.

---

## Phase 8 — Docker Self-Hosting, PostgreSQL Adapter & AI Quality Eval Suite

1. Create `deploy/Dockerfile.web`, `deploy/Dockerfile.worker`, `deploy/Dockerfile.sandbox`, and `deploy/docker-compose.yml` (with optional `postgres` + `ollama` compose profile!).
2. Implement PostgreSQL `StorageRepository` parity + schema migrations.
3. Build `evals/` benchmark suite (20+ seeded vulnerability/bug/clean PRs) measuring Recall, Precision, and Line Accuracy.
4. **Final End-to-End Verification Gate:**
   - Full `npm test`, `npm run typecheck`, `npm --workspace=apps/web run lint`, `npm run build`, `apps/vscode-ext` compile.
   - Start live `apps/web`, test Zero-Key Chat Bridge roundtrip via MCP/Relay, test signed webhook -> `worker --once`, verify `/analytics` & `/audit` CSV exports, and reset demo seed cleanly.
