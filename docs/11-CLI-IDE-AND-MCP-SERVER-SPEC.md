# 11 — CLI, Agent Skills, IDE Extensions & Bidirectional MCP Server

## 1. `mergeguard` CLI (`apps/cli`)

Single TypeScript entry point (`apps/cli/src/index.ts`, `"bin": { "mergeguard": "./src/index.ts" }`), powered by shared workspace packages.

### Complete Command Reference

| Command | Purpose & Flags |
|---|---|
| `mergeguard init` | **Interactive Setup Wizard:** Detects Node/Git/Ollama/installed CLIs (`claude`, `codex`, `gemini`), generates `.env.local` & `.mergeguard.yaml`, optionally registers MCP server config for Antigravity/Claude/Cursor, and seeds demo DB |
| `mergeguard skills install` | Auto-discovers installed coding agents (Antigravity, Claude Code, Codex, Gemini CLI, Cursor) and installs MergeGuard self-review skills & optional pre-commit/stop hooks |
| `mergeguard plan` | **Issue Planner:** Generates a Code-Graph-backed phased implementation plan & coding-agent prompt from an issue URL/key (`#42`, `ENG-128`) or prompt string |
| `mergeguard review` | Reviews local git diff (`--staged`, `--uncommitted`, `--base <branch>`).<br>Modes: `--agent` (compact coding-agent output), `--prompt-only` (Zero-Key Chat Prompt Pack to stdout/clipboard), `--plain`, `--json`, `--provider <chat_bridge\|agent_cli\|ollama\|gemini\|openai\|anthropic\|mock>`, `--fail-on <critical\|high>` |
| `mergeguard apply-review` | Applies a response copied from Normal Chat (`--run <id> --file <resp.json>` or stdin) -> validates diff lines, saves to DB, and optionally publishes to GitHub (`--publish`) |
| `mergeguard triage` | Terminal PR triage queue (`--priority P0..P3`, `--action-only`, `--repo`, `--sync`, `--json`) |
| `mergeguard checks` | Evaluates Pre-Merge Checks locally (`--base main`, `--strict`) |
| `mergeguard security-scan` | Runs deep security & OSV supply-chain audit (`--path`, `--json`) |
| `mergeguard config validate` | Validates 4-layer config (`.mergeguard.yaml` / `.coderabbit.yaml` + `AGENTS.md`) |
| `mergeguard tunnel` | Starts **Reverse Tunnel** forwarding signed webhooks to `http://127.0.0.1:3000/api/webhooks/github` |
| `mergeguard worker` | Consumes `job_queue` + ticks scheduled reports (`--once`, `--poll-ms <n>`) |

### Coding Agent Skill (`apps/cli/skills/mergeguard-review/SKILL.md`)
Installable skill enabling Claude Code, Codex, Gemini CLI, and Antigravity to execute `mergeguard review --agent --fail-on high` automatically after writing code.

---

## 2. IDE Extensions (`apps/vscode-ext` + JetBrains Blueprint)

1. **VS Code / Cursor / Windsurf / Antigravity (`apps/vscode-ext`, bundled via `esbuild`):**
   - Commands: `MergeGuard: Review Uncommitted Changes`, `MergeGuard: Review Branch vs Base`, `MergeGuard: Export Prompt Pack for Chat`, `MergeGuard: Clear Diagnostics`.
   - Sidebar TreeView (`mergeguard.findingsView`), inline `DiagnosticCollection` squigglies, *"Fix with AI suggestion"* & *"Copy AI Agent Prompt"* `CodeActionProvider`, Status Bar indicator.
   - Zero-Key friendly: talks to local MergeGuard server (`http://localhost:3000`), local `Ollama`, or exports Prompt Pack straight to editor chat!
2. **JetBrains Plugin Blueprint (`IntelliJ` / `WebStorm` / `PyCharm`):**
   - External Annotator + Tool Window invoking `mergeguard review --json --staged` and rendering `HighlightInfo` + `IntentionAction` quick fixes.

---

## 3. Bidirectional MCP Server (`apps/mcp`)

Runs over **stdio** (for Antigravity, Claude Desktop, Cursor, Windsurf) and optional **HTTP/SSE**. Unlike read-only MCP tools, MergeGuard's MCP server supports **both reading/management AND executing Zero-Key Chat-Bridge reviews right inside your normal chat**!

### Complete MCP Tool Catalog (25 Tools)

| Category | Tool Name | Purpose |
|---|---|---|
| **Normal-Chat AI Bridge** | `mergeguard_list_pending_relays` | Lists PR reviews waiting in `awaiting_external_ai` for your chat AI to review |
| *(Zero API Key!)* | `mergeguard_prepare_pr_review` | Fetches PR diff/context from GitHub directly from chat, creates `awaiting_external_ai` session & returns Prompt Pack in one call |
| | `mergeguard_claim_relay_prompt` | Returns the complete secret-redacted 1:1 Context + numbered diff + `ChatRelaySubmission` JSON contract |
| | `mergeguard_submit_relay_result` | Accepts structured `ChatRelaySubmission` JSON from chat -> validates lines, merges SARIF, persists & optionally posts to GitHub |
| | `mergeguard_prepare_local_relay` | Prepares a zero-key Prompt Pack directly from a local workspace git diff |
| **Reviews & Walkthroughs** | `mergeguard_trigger_review` | Triggers a PR review (sync, queued, or `chat_bridge` mode) |
| | `mergeguard_get_pr_review` | Returns walkthrough, Mermaid diagram, effort/risk, slop score & inline comments |
| | `mergeguard_review_local_diff` | Runs local diff review (`uncommitted`, `staged`, `base`) |
| | `mergeguard_update_comment_status` | Marks an inline comment `resolved`, `applied`, or `dismissed` |
| **PR Triage** | `mergeguard_get_triage_queue` | Queries sorted PR queue + reasoning + summary KPIs |
| | `mergeguard_override_priority` | Sets/clears manual `P0`–`P3` override with audit trail |
| | `mergeguard_sync_repo` | Syncs open PRs from GitHub/GitLab/Bitbucket/Azure |
| **Pre-Merge & Security** | `mergeguard_run_pre_merge_checks` | Evaluates built-in & custom NL gates |
| | `mergeguard_trigger_security_scan` | Starts deep security + OSV supply-chain scan |
| | `mergeguard_get_security_findings` | Returns open CWE/OSV findings & remediation patches |
| **Context & Learnings** | `mergeguard_query_code_graph` | Queries AST callers, callees & tests for a symbol/file |
| | `mergeguard_query_learnings` | Searches active repo/org learnings |
| | `mergeguard_add_learning` | Persists a new team rule/convention |
| **Repos, Reports & Audit** | `mergeguard_list_repos` | Lists tracked repos, configs & `AGENTS.md` status |
| | `mergeguard_get_analytics` | Returns metrics KPIs & Knowledge Base coverage |
| | `mergeguard_generate_report` | Generates on-demand standup/digest report |
| | `mergeguard_get_audit_logs` | Queries governance audit log events |
| **Issue Planner & Agent Tasks** | `mergeguard_create_coding_plan` | Researches Code Graph + rules to generate a phased Coding Plan from an issue or prompt |
| | `mergeguard_triage_issue` | Investigates a bug issue against the Code Graph + recent PRs and returns root-cause analysis |
| | `mergeguard_create_code_task` | Packages an approved Coding Plan or unresolved PR comments into an agent-ready task payload |
