# 07 — Pre-Merge Checks, Security Gate, Finishing Touches & Chat Commands

## 1. Pre-Merge Checks Engine (`packages/core/src/preMergeChecks.ts`)

All Pre-Merge Checks (including paid security & custom checks) are **100% free** and publish native **GitHub Check Runs** (or GitLab/Bitbucket statuses) in **Warning Mode** (`neutral`) or **Error Mode** (`failure` — blocks merge!).

### A. Built-In Checks
1. **`pr_title_desc`:** Validates Conventional Commits / custom regex, minimum PR description length, and absence of empty template placeholders.
2. **`docstring_coverage`:** Computes AST documentation coverage across newly added/modified exported functions, classes, and methods against configured `threshold` (default `80%`, configurable).
3. **`linked_issue_scope`:** Fetches linked Jira / Linear / GitHub Issue acceptance criteria and evaluates whether the diff completely satisfies the ticket without unrelated scope creep.
4. **`security_gate` (Free `CodeRabbit Secure` Parity):** Checks Attack Surface Delta (`attackSurface`), OSV lockfile vulnerabilities, secret detections, and `critical`/`high` security findings; blocks PR merge when configured in `error` mode.

### B. Custom Natural-Language Policy Checks
Teams define policies either inline in `.mergeguard.yaml` OR as modular files under `.mergeguard/pre-merge-checks/*.yaml`:
```yaml
name: "Database Migration Rollback Safety"
mode: "error" # warning | error
instructions: "All SQL or ORM migrations must include a backward-compatible rollback/down step and avoid full table locks without concurrent indexes."
```
Evaluated via configured AI backend (`ChatBridgeProvider`, `Ollama`, `AgentCli`, or Cloud LLM) -> `{ status: "pass" | "warn" | "fail", summary, evidenceLocations }`.

---

## 2. Interactive PR Chat, Walkthrough Checkboxes & Finishing Touches (`@mergeguard`)

Triggered via PR comments (`issue_comment: created`), **interactive Walkthrough checkboxes** (`issue_comment: edited` on `<!-- mergeguard:walkthrough -->`), or CLI/Web UI:

- **Checkbox Idempotency:** Each checked `[x]` action item inside the Walkthrough comment is tracked in `pull_requests.processed_walkthrough_actions_json` so subsequent edits on other checkboxes never re-trigger an already-completed action.
- **Custom Finishing Touch Recipes & Delivery Modes:** Teams can define custom finishing recipes in `.mergeguard.yaml` (`finishing_touches.custom_recipes`) and choose how generated code (unit tests, docstrings, conflict fixes) is delivered (`apply_mode: "comment_patch" | "commit_to_branch" | "stacked_pr"`).

| Command / Finishing Touch | Behavior |
|---|---|
| `@mergeguard review` | Incremental review of commits since last reviewed SHA |
| `@mergeguard full review` | Full from-scratch review of all files in PR |
| `@mergeguard generate unit tests` | Detects repo framework (`node:test`, `vitest`, `jest`, `pytest`, `go test`), analyzes edge cases, generates tests as PR patch / branch commit |
| `@mergeguard generate docstrings` | Generates idiomatic docstrings/JSDoc for undocumented modified exports |
| `@mergeguard simplify` | Proposes cleaner refactors reducing cyclomatic complexity & nesting |
| `@mergeguard fix unresolved` | Collects all open `review_comments`, resolves suggestions into a clean patch / follow-up prompt |
| `@mergeguard resolve conflicts` | **Merge Conflict Assistant:** parses `<<<<<<< / ======= / >>>>>>>` conflict hunks between base & head and proposes clean resolution preserving both intents |
| `@mergeguard diagnose ci` | Fetches failed CI job logs via GitHost API, redacts secrets, isolates root cause & proposes fix |
| `@mergeguard create issue` / UI Button | **Create Jira / Linear / GitHub Issue** pre-filled directly from any `review_comment` |
| `@mergeguard configuration` | Prints effective 4-layer resolved config + `AGENTS.md` sources |
| `@mergeguard pause` / `resume` | Pauses/resumes automatic reviews on the PR |
| `@mergeguard resolve` | Marks active MergeGuard review threads resolved (via GitHub GraphQL `resolveReviewThread`) |
| `@mergeguard help` | Posts command catalog |
| `@mergeguard <question>` | Context-aware Q&A using Code Graph + learnings; auto-extracts durable team preferences into `learnings` |
