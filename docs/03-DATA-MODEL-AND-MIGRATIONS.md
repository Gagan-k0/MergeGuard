# 03 — Complete Relational Data Model, State Machines & Migrations

All tables live in a single database (`<monorepoRoot>/data/mergeguard.sqlite` locally via `MERGEGUARD_DB_PATH`, mirrored cleanly for PostgreSQL in Phase 8).

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
  repositories ||--o{ pull_requests : "tracks"
  repositories ||--o{ coding_plans : "plans"
  repositories ||--o{ learnings : "scopes"
  repositories ||--o{ code_graph_nodes : "indexes"
  repositories ||--o{ security_scans : "scans"
  pull_requests ||--o{ review_runs : "receives"
  pull_requests ||--o{ pre_merge_check_results : "evaluates"
  review_runs ||--o{ review_comments : "produces"
  review_runs ||--o| chat_relay_sessions : "bridges"
  report_schedules ||--o{ generated_reports : "generates"
  security_scans ||--o{ security_findings : "discovers"
  users ||--o{ audit_logs : "records"
  users ||--o{ api_keys : "owns"
```

---

## 2. Full Schema Definitions (`packages/db/src/migrations/001_initial.sql`)

### A. Repositories & 4-Layer Config Cache
```sql
CREATE TABLE IF NOT EXISTS repositories (
  id TEXT PRIMARY KEY,                      -- URL-safe makeRepoId(provider, fullName) -> "repo_<16hex>"
  provider TEXT NOT NULL DEFAULT 'github',  -- "github" | "gitlab" | "bitbucket" | "azure"
  owner TEXT NOT NULL,
  repo TEXT NOT NULL,
  full_name TEXT NOT NULL,                  -- "owner/repo"
  installation_id INTEGER,
  default_branch TEXT NOT NULL DEFAULT 'main',
  config_yaml TEXT,                         -- cached .mergeguard.yaml / .coderabbit.yaml
  agent_rules_md TEXT,                      -- cached AGENTS.md / CLAUDE.md / .cursorrules
  ui_overrides_json TEXT NOT NULL DEFAULT '{}',
  knowledge_repos_json TEXT NOT NULL DEFAULT '[]',
  auto_review_enabled INTEGER NOT NULL DEFAULT 1,
  last_synced_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (provider, full_name)
);
```

### B. Pull Requests & Triage State
```sql
CREATE TABLE IF NOT EXISTS pull_requests (
  id TEXT PRIMARY KEY,                      -- URL-safe makePrId(provider, repo, number) -> "pr_<16hex>"
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  repo TEXT NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  url TEXT NOT NULL,
  head_sha TEXT NOT NULL DEFAULT '',
  base_branch TEXT NOT NULL DEFAULT 'main',
  head_branch TEXT NOT NULL DEFAULT '',
  is_draft INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'open',       -- "open" | "closed" | "merged"
  ci_status TEXT NOT NULL DEFAULT 'neutral',-- "success" | "failure" | "pending" | "neutral"
  mergeable_state TEXT NOT NULL DEFAULT 'unknown', -- "clean" | "dirty" | "blocked" | "unknown"
  review_decision TEXT NOT NULL DEFAULT 'NONE',    -- "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | "NONE"
  requested_reviewers TEXT NOT NULL DEFAULT '[]',
  labels TEXT NOT NULL DEFAULT '[]',
  changed_files TEXT NOT NULL DEFAULT '[]',
  files_changed_count INTEGER NOT NULL DEFAULT 0,
  additions INTEGER NOT NULL DEFAULT 0,
  deletions INTEGER NOT NULL DEFAULT 0,
  risk_flags TEXT NOT NULL DEFAULT '[]',
  external_issue_provider TEXT,                    -- "github" | "jira" | "linear" | null
  external_issue_key TEXT,
  external_issue_title TEXT,
  external_issue_priority TEXT NOT NULL DEFAULT 'none',
  blocked_prs_count INTEGER NOT NULL DEFAULT 0,
  slop_score INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'demo',
  reviews_paused INTEGER NOT NULL DEFAULT 0,
  last_reviewed_sha TEXT,                          -- tracks incremental anchor for rebase/force-push safety
  processed_walkthrough_actions_json TEXT NOT NULL DEFAULT '[]', -- idempotent Walkthrough checkbox guard
  workflow_state TEXT NOT NULL,                    -- "blocked_by_ci" | "waiting_on_author" | "ready_to_merge" | "awaiting_review"
  next_action TEXT NOT NULL,
  requires_action INTEGER NOT NULL DEFAULT 1,
  score INTEGER NOT NULL DEFAULT 0,
  auto_priority TEXT NOT NULL,                     -- "P0" | "P1" | "P2" | "P3"
  priority TEXT NOT NULL,
  manual_priority_override TEXT,
  reasoning TEXT NOT NULL,                         -- JSON PrReasoning
  updated_at TEXT NOT NULL,
  UNIQUE (repo_id, number)
);
```

### C. Review Runs, Comments & Zero-Key Chat Relay Sessions
```sql
CREATE TABLE IF NOT EXISTS review_runs (
  id TEXT PRIMARY KEY,
  pr_id TEXT NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repo TEXT NOT NULL,
  pr_number INTEGER NOT NULL,
  commit_sha TEXT NOT NULL,
  base_sha TEXT,
  trigger_type TEXT NOT NULL,               -- "webhook" | "manual" | "chat" | "cli" | "mcp" | "demo"
  review_mode TEXT NOT NULL DEFAULT 'incremental', -- "incremental" | "full"
  status TEXT NOT NULL,                     -- "queued" | "running" | "awaiting_external_ai" | "completed" | "failed"
  provider TEXT NOT NULL,                   -- "chat_bridge" | "agent_cli" | "ollama" | "gemini" | "openai" | "anthropic" | "mock"
  model TEXT NOT NULL,
  summary_md TEXT NOT NULL DEFAULT '',
  walkthrough_json TEXT NOT NULL DEFAULT '[]',
  diagram_type TEXT,                        -- "sequenceDiagram" | "flowchart" | "erDiagram" | "classDiagram"
  diagram_mermaid TEXT,
  effort_score INTEGER,                     -- 1..5
  merge_risk TEXT,                          -- "Minimal" | "Low" | "Medium" | "High" | "Critical"
  slop_assessment_json TEXT,
  attack_surface_json TEXT,                 -- JSON AttackSurfaceDelta
  external_summary_comment_id TEXT,         -- GitHub/GitLab/Bitbucket/Azure summary comment ID
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  critic_dropped_count INTEGER NOT NULL DEFAULT 0, -- findings filtered by Stage 3 Critic Verifier
  duration_ms INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS chat_relay_sessions (
  id TEXT PRIMARY KEY,
  review_run_id TEXT NOT NULL UNIQUE REFERENCES review_runs(id) ON DELETE CASCADE,
  pr_id TEXT NOT NULL,
  prompt_pack_md TEXT NOT NULL,             -- Redacted diff + Code Graph + Rules + JSON output contract
  valid_lines_json TEXT NOT NULL,           -- Map<path, number[]> to validate submitted response
  static_findings_json TEXT NOT NULL DEFAULT '[]',
  raw_response TEXT,                        -- Response submitted via MCP or Web/CLI Paste-Back
  status TEXT NOT NULL DEFAULT 'pending',   -- "pending" | "submitted" | "expired"
  created_at TEXT NOT NULL,
  submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS review_comments (
  id TEXT PRIMARY KEY,
  review_run_id TEXT NOT NULL REFERENCES review_runs(id) ON DELETE CASCADE,
  pr_id TEXT NOT NULL,
  external_comment_id TEXT,
  path TEXT NOT NULL,
  line INTEGER NOT NULL,
  end_line INTEGER,
  side TEXT NOT NULL DEFAULT 'RIGHT',
  severity TEXT NOT NULL,                   -- "critical" | "high" | "medium" | "low" | "nit"
  category TEXT NOT NULL,                   -- "bug" | "security" | "performance" | "concurrency" | "maintainability" | "testing" | "style"
  source_tool TEXT NOT NULL DEFAULT 'llm',
  title TEXT NOT NULL,
  body_md TEXT NOT NULL,
  suggestion_code TEXT,
  ai_agent_prompt TEXT,
  fingerprint TEXT,                         -- SHA-256(prId + path + category + normalizedTitle) for dedup
  comment_bucket TEXT NOT NULL DEFAULT 'inline', -- "inline" | "outside_diff_range" | "nitpick"
  verified_by_critic INTEGER NOT NULL DEFAULT 1,
  critic_confidence REAL NOT NULL DEFAULT 1.0,
  external_issue_key TEXT,                  -- Created Jira/Linear issue if filed from comment
  status TEXT NOT NULL DEFAULT 'open',      -- "open" | "resolved" | "applied" | "dismissed"
  created_at TEXT NOT NULL
);
```

### D. Pre-Merge Checks, Learnings, Code Graph, Security & Reports
```sql
CREATE TABLE IF NOT EXISTS pre_merge_check_results (
  id TEXT PRIMARY KEY,
  review_run_id TEXT NOT NULL REFERENCES review_runs(id) ON DELETE CASCADE,
  pr_id TEXT NOT NULL,
  check_name TEXT NOT NULL,
  check_type TEXT NOT NULL,                 -- "builtin" | "security_gate" | "custom_nl"
  mode TEXT NOT NULL,                       -- "warning" | "error"
  status TEXT NOT NULL,                     -- "pass" | "warn" | "fail" | "skipped"
  external_check_run_id TEXT,
  summary TEXT NOT NULL,
  details_md TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS learnings (
  id TEXT PRIMARY KEY,
  repo_id TEXT REFERENCES repositories(id) ON DELETE CASCADE,
  repo TEXT,                                -- NULL = org/global
  category TEXT NOT NULL DEFAULT 'convention',
  rule_text TEXT NOT NULL,
  source_context TEXT NOT NULL DEFAULT '',
  confidence REAL NOT NULL DEFAULT 1.0,
  usage_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS code_graph_nodes (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  symbol_name TEXT NOT NULL,
  symbol_kind TEXT NOT NULL,
  signature TEXT NOT NULL DEFAULT '',
  content_hash TEXT NOT NULL,
  line_start INTEGER NOT NULL DEFAULT 1,
  line_end INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS code_graph_edges (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  from_node_id TEXT NOT NULL REFERENCES code_graph_nodes(id) ON DELETE CASCADE,
  to_node_id TEXT NOT NULL REFERENCES code_graph_nodes(id) ON DELETE CASCADE,
  edge_type TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS semantic_chunks (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,                -- "code" | "doc" | "pr_summary" | "knowledge_repo"
  file_path TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  tokens_json TEXT NOT NULL,
  embedding_json TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS security_scans (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  branch TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  scan_scope TEXT NOT NULL DEFAULT 'repo',  -- "pr" | "repo" | "supply_chain"
  status TEXT NOT NULL,                     -- "queued" | "running" | "completed" | "failed"
  findings_count INTEGER NOT NULL DEFAULT 0,
  critical_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS security_findings (
  id TEXT PRIMARY KEY,
  scan_id TEXT NOT NULL REFERENCES security_scans(id) ON DELETE CASCADE,
  repo_id TEXT NOT NULL,
  path TEXT NOT NULL,
  line INTEGER NOT NULL,
  severity TEXT NOT NULL,
  cwe_id TEXT,
  package_name TEXT,                        -- Populated for OSV supply-chain findings
  source_tool TEXT NOT NULL,
  title TEXT NOT NULL,
  exploitability_notes TEXT NOT NULL,
  remediation_patch TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS report_schedules (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  repo_filter TEXT NOT NULL DEFAULT 'ALL',
  cron_expr TEXT NOT NULL,
  prompt_template TEXT NOT NULL,
  delivery_channel TEXT NOT NULL,           -- "ui_only" | "slack" | "discord" | "teams" | "email"
  webhook_env_key TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  last_run_at TEXT,
  next_run_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS generated_reports (
  id TEXT PRIMARY KEY,
  schedule_id TEXT REFERENCES report_schedules(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  content_md TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'saved',
  created_at TEXT NOT NULL
);
```

### E. Enterprise Governance (Free & Open Source): Users, RBAC, API Keys & Audit Logs
```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  github_login TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'local', -- "local" | "github" | "oidc"
  role TEXT NOT NULL DEFAULT 'org_admin',      -- "org_admin" | "maintainer" | "reviewer" | "viewer"
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT NOT NULL,                    -- e.g. "mg_live_9f2a"
  key_hash TEXT NOT NULL UNIQUE,               -- SHA-256 hash; raw key shown once on creation
  scopes_json TEXT NOT NULL DEFAULT '["read:metrics","read:triage"]',
  last_used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL,                      -- user_id, "system", or "cli"
  actor_source TEXT NOT NULL,                  -- "web" | "api_key" | "webhook" | "cli" | "mcp"
  action TEXT NOT NULL,                        -- e.g. "priority_override", "learning_created", "config_updated", "security_scan_started"
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  delivery_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL DEFAULT 'github',
  event_name TEXT NOT NULL,
  action TEXT,
  repo TEXT,
  received_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS job_queue (
  id TEXT PRIMARY KEY,
  job_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  last_error TEXT,
  run_after TEXT NOT NULL,
  locked_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coding_plans (
  id TEXT PRIMARY KEY,
  repo_id TEXT NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  issue_provider TEXT NOT NULL,             -- "github" | "jira" | "linear" | "manual"
  issue_key TEXT,                           -- e.g. "#42" or "ENG-128"
  title TEXT NOT NULL,
  plan_md TEXT NOT NULL,
  impacted_files_json TEXT NOT NULL DEFAULT '[]',
  phases_json TEXT NOT NULL DEFAULT '[]',
  agent_prompt TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft',     -- "draft" | "approved" | "handed_off" | "completed"
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS worker_heartbeats (
  worker_id TEXT PRIMARY KEY,
  last_seen_at TEXT NOT NULL,
  active_job_id TEXT,
  host_info TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);
```

> **Cross-Database Rule (`StorageRepository`):** Never embed dialect-specific SQL (`datetime('now')`, `INSERT OR IGNORE`) outside `SqliteStorageRepository`. Always generate UTC ISO-8601 timestamps in Node (`new Date().toISOString()`) and follow the `StorageRepository` contract in [16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./16-CANONICAL-CONTRACTS-AND-SCHEMAS.md).

---

## 3. Review Run State Machine (Including Zero-Key Chat Bridge)

```mermaid
stateDiagram-v2
  [*] --> queued : Webhook or manual trigger
  queued --> running : Worker claims job
  running --> awaiting_external_ai : Mode = chat_bridge (Prompt Pack saved)
  awaiting_external_ai --> completed : Chat / MCP submits validated result
  running --> completed : Local CLI / Ollama / Cloud LLM finishes
  running --> failed : Unrecoverable error after max retries
  failed --> queued : Manual retry
```
