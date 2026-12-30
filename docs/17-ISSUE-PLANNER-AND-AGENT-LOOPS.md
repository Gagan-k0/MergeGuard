# 17 — Issue Planner, Issue Triage & Coding Agent Self-Healing Loops

This specification covers how **MergeGuard** accelerates **upstream planning** (before code is written) and **coding-agent iteration loops** (Claude Code, Antigravity, Codex, Cursor, Windsurf, Gemini CLI) so both human developers and AI coding agents ship higher-quality PRs faster.

---

## 1. End-to-End Agentic Development Loop

```mermaid
flowchart LR
  ISS["GitHub / Jira / Linear Issue (or Idea)"] --> PLAN["Issue Planner (@mergeguard plan)"]
  PLAN -->|"Phased Plan + Files + Agent Prompt"| EDIT["Plan Editor (/plans or Issue Thread)"]
  EDIT -->|"Assign / Hand off"| AGENT["Coding Agent (Antigravity, Claude Code, Codex, Cursor)"]
  AGENT -->|"Writes Code"| HOOK["Agent Skill / Stop Hook (mergeguard review --agent)"]
  HOOK -->|"aiAgentPrompt + Suggestion Fixes"| AGENT
  HOOK -->|"0 critical/high findings"| PR["Open Pull Request"]
  PR -->|"Planner + Stage 1/2/3 Critic + Gates"| MERGE["Human Review & Merge"]
```

---

## 2. Issue Planner & Collaborative Plan Editor

Instead of coding agents guessing where files live or missing cross-file callers:

### A. Triggers
1. **Manual Command:** Comment `@mergeguard plan` on a GitHub/GitLab issue, run `mergeguard plan "Add OIDC SSO support"` in CLI, or invoke `mergeguard_create_coding_plan` via MCP.
2. **Auto-Planning Rules (`.mergeguard.yaml` `automations.planning`):**
   - Automatically generates a coding plan when an issue matches configured **Issue Type** (`bug`, `feature`), **Labels** (`ready-for-plan`, `enhancement`), **Assignee**, or **Status**.

### B. How the Planner Researches the Repo
1. Parses issue title, description, and acceptance criteria.
2. Queries the **Live Structural Code Graph** (`packages/context/src/graph.ts`) and **Hybrid Semantic Index** (`packages/context/src/semantic.ts`) for matching symbols, routes, database tables, and existing test suites.
3. Loads repo rules (`.mergeguard.yaml`, `AGENTS.md`, `CLAUDE.md`) and active `learnings`.
4. Outputs a structured `CodingPlanRecord` persisted in `coding_plans`:
   - **Problem & Architectural Summary**
   - **Impacted Files & Callers** (exact file paths + why each changes)
   - **Phased Implementation Steps** (Phase 1..N with testable acceptance criteria)
   - **Security & Migration Risks** (e.g., auth boundaries, rollback SQL needed)
   - **Copyable Coding Agent Execution Prompt** (ready for Antigravity / Claude / Codex / Cursor)

### C. Collaborative Refinement & Handoff
- **GitHub / GitLab Issues:** Posts the plan as an editable comment; developers reply inline to refine architectural choices before implementation.
- **Jira / Linear / Web UI (`/plans`):** Interactive **Plan Editor** with Markdown preview, revision history (`version`), inline refinement notes, and `"Create Coding Task / Export Prompt"` handoff.

---

## 3. Automated Issue Root-Cause Triage

When a new Bug Issue is created (or `mergeguard_triage_issue` is called):
1. Extracts stack traces, error messages, endpoint paths, or symbol names from the issue text.
2. Searches the **Code Graph + Semantic Index + recent PR history**.
3. Posts a concise **Root-Cause Investigation** comment:
   - Most likely root-cause file(s) & line ranges
   - Related recent changes
   - Initial reproduction test checklist and priority hint (`P0`–`P3`)

---

## 4. Coding Agent Skills, Hooks & Self-Healing Loops

### A. One-Command Skill & Hook Installer (`mergeguard skills install`)
Auto-discovers installed AI coding environments on the developer's machine and writes clean skill/hook configs (with explicit confirmation):
- **Antigravity:** `~/.gemini/antigravity/skills/mergeguard-review/SKILL.md` (or workspace `.agents/skills/`)
- **Claude Code:** `~/.claude/skills/mergeguard-review/SKILL.md` + optional `Stop` / `PostToolUse` hook template
- **Codex / Gemini CLI:** `~/.codex/skills/` / `~/.gemini/skills/`
- **Cursor / Windsurf:** `.cursor/rules/mergeguard.mdc`

### B. Agent Output Mode (`mergeguard review --agent`)
Designed specifically for coding agents (no ASCII art, no ANSI color clutter, deterministic ordering):
- Groups findings strictly by actionability (`[CRITICAL]`, `[HIGH]`, `[MEDIUM]`, `[NITPICK]`).
- Includes exact file path, line range, static tool provenance, drop-in code patch, and a structured **`Agent Fix Prompt`** so the coding agent applies the fix in 1 edit turn.
- Returns non-zero exit code when `--fail-on <critical|high>` triggers, forming an automated **write -> `mergeguard review --agent` -> self-heal -> commit** loop!

---

## 5. Declarative PR & Issue Automations (`.mergeguard.yaml`)

```yaml
automations:
  issue_triage:
    enabled: true
    labels: ["bug"]
  issue_planner:
    enabled: true
    labels: ["ready-for-plan"]
  agent_handoff:
    enabled: true
    trigger_label: "ready-for-agent" # prepares coding plan + task payload for connected MCP / Agent CLI
    apply_mode: "stacked_pr"         # comment_patch | commit_to_branch | stacked_pr
  ci_self_heal:
    enabled: true
    auto_diagnose_on_failure: true
    max_attempts: 2
```
