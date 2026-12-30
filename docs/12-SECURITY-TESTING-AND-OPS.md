# 12 — Security Architecture, Threat Model, Testing, Evals & Self-Hosting Ops

## 1. Threat Model & Mitigations

| Threat | Attack Vector | Mitigation in MergeGuard |
|---|---|---|
| **Arbitrary Code Execution via PR** | Malicious fork PR alters `package.json` `postinstall`, `.eslintrc.js`, or Makefile | Never run `npm install` or execute untrusted repo scripts on host. External tools run via `execFile` (`shell: false`) with timeouts inside hardened non-privileged Docker `sandbox` (`--network=none`, `read_only: true`, `cap_drop: ALL`). |
| **Prompt Injection** | PR comment or diff instructs AI to ignore rules or approve vulnerable code | Untrusted data wrapped in `<untrusted_*>` delimiters, strict JSON output schema validation, zero write/shell tool execution during PR review. |
| **Secret Leak to Cloud/Normal Chat** | Developer commits `.env` key or token; Prompt Pack copies it to chat or LLM | Mandatory `redactSecrets()` pass runs on **every** context pack (including `chat_bridge` Prompt Packs!) before output, replacing keys/PEMs with `[REDACTED_SECRET]`. |
| **Spoofed Webhooks / Tunnel Forgery** | Attacker posts forged webhook directly or over tunnel | Verify `X-Hub-Signature-256` on raw UTF-8 body via `crypto.timingSafeEqual`; Reverse Tunnel forwards raw unmodified body & headers so signature check stays end-to-end. |
| **Unauthorized Team Access** | Multi-user deployment accessed without role checks or CSRF on local server | Optional Team Mode (`MERGEGUARD_AUTH_MODE=oidc`) enforces OIDC/GitHub SSO + RBAC (`org_admin`, `maintainer`, `reviewer`, `viewer`) + hashed `mg_` API keys + immutable `audit_logs`. Local mode binds `127.0.0.1` by default and validates `Origin` on mutating requests. |
| **Path Traversal & SSRF** | `b/../../etc/passwd` in diff or private IP webhook URL | Canonical path bounds check (`resolved.startsWith(repoRoot + path.sep)`) and outbound URL blocklist against RFC1918 / `169.254.169.254` metadata IPs. |

---

## 2. Offline-First Test Pyramid & AI Quality Evals

1. **Unit Tests (`node --test packages/*/tests/*.test.ts`):**
   - Diff hunk line-mapper, Triage classifier + External Gate, 4-layer config loader + `.coderabbit.yaml` compatibility, secret redactor, Code Graph AST traversal, Slop detector, SARIF normalizer, OSV lockfile parser, HMAC/JWT crypto.
2. **Integration Tests (`100%` Offline):**
   - Isolated temp SQLite DB (`MERGEGUARD_DB_PATH`) covering migrations, seeding, atomic job claims, stale-lock recovery, RBAC/audit logs, and **Chat Bridge (`awaiting_external_ai` -> `submit-relay` -> completed)** flow!
   - Full pipeline tests with `MockLlmProvider`, mocked GitHub REST responses, `mergeguard worker --once`, `mergeguard tunnel` raw-body relay verification, and MCP JSON-RPC tool invocation tests.
3. **AI Precision/Recall Evaluation Suite (`evals/`, Phase 8):**
   - 20+ real benchmark diffs (SQLi, JWT `none`, race conditions, N+1 queries, SSRF, missing migration rollback, clean PRs).
   - Reports **Recall**, **Precision** (low false positives on clean PRs), and **Line Accuracy**.

---

## 3. Environment Configuration & Self-Hosting (`deploy/docker-compose.yml`)

### `.env.example` Categories
- **AI Mode (Zero-Key works out of the box!):** `MERGEGUARD_LLM_PROVIDER` (`auto|chat_bridge|agent_cli|ollama|gemini|openai|anthropic|mock`), `MERGEGUARD_ALLOW_AGENT_CLI`, `OLLAMA_BASE_URL`, optional `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`.
- **Git Hosts:** `GITHUB_TOKEN` (PAT mode) or `GITHUB_APP_ID` + `GITHUB_APP_PRIVATE_KEY` + `GITHUB_WEBHOOK_SECRET`, `GITHUB_API_URL`, optional `GITLAB_TOKEN`, `BITBUCKET_TOKEN`, `AZURE_DEVOPS_TOKEN`.
- **Auth & Storage:** `MERGEGUARD_AUTH_MODE` (`local|oidc`), `MERGEGUARD_DB_PATH` (SQLite) or `DATABASE_URL` (PostgreSQL).
- **Optional Integrations:** `JIRA_*`, `LINEAR_API_KEY`, `SLACK_*`, `DISCORD_WEBHOOK_URL`, `TEAMS_WEBHOOK_URL`, `SMTP_*`.

### Docker Compose Stack (100% Free Self-Hosting)
- `web`: Next.js standalone production server (`node:24-alpine`).
- `worker`: runs `mergeguard worker` (job queue + scheduled cron reports).
- `sandbox`: hardened static analyzer runner (`ast-grep`, `gitleaks`, `osv-scanner`, `trivy`, `ruff`, `actionlint`, `shellcheck`, `oasdiff`).
- `postgres`: PostgreSQL 16 (optional `pgvector`) for multi-replica teams.
- `ollama` *(optional compose profile `local-ai`)*: runs local open-source models completely offline!
