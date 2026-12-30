# 05 — Zero-Key AI Chat Bridges, Cloud LLM Router & Review Orchestrator (`packages/llm` + `packages/core`)

MergeGuard works **with zero paid API keys** by connecting directly to your normal AI chat or local open models, while also supporting cloud LLM API keys when unattended automation is desired.

---

## 1. The 5 AI Execution Backends (`packages/llm`)

All backends implement one unified `AiInferenceEngine` port:

```ts
export type AiBackendName =
  | "chat_bridge"        // Zero-Key: Normal Chat via MCP or Copy/Paste Prompt-Pack Relay
  | "agent_cli"          // Zero-Key: Local installed authenticated CLIs (claude, codex, gemini, opencode)
  | "ollama"             // Zero-Key: Local offline Ollama / LM Studio / vLLM
  | "gemini"             // Optional Cloud API key (has generous free tier)
  | "openai"             // Optional Cloud API key
  | "anthropic"          // Optional Cloud API key
  | "openai_compatible"  // OpenRouter / LiteLLM / custom endpoint
  | "mock";              // Deterministic offline test & demo mode
```

### Auto-Detection Order (`resolveDefaultBackend()`)
When `MERGEGUARD_LLM_PROVIDER` is not explicitly set:
1. If any cloud key is configured (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) -> select that cloud provider.
2. Else probe `http://127.0.0.1:11434/api/tags` (`Ollama` running locally with a downloaded model) -> select `"ollama"`.
3. Else check if a user-installed coding CLI (`claude`, `codex`, `gemini`, `opencode`) is available on `PATH` (when `MERGEGUARD_ALLOW_AGENT_CLI=true`) -> select `"agent_cli"`.
4. Else default seamlessly to **`"chat_bridge"`** (Normal Chat / MCP + Prompt-Pack Relay) — **never crashes asking for a paid API key!**

---

## 2. How Zero-Key "Normal Chat" (`chat_bridge`) Works End-to-End

Designed so a user chatting with **Antigravity, Claude, ChatGPT, Gemini, or Cursor** can drive MergeGuard without ever creating an API key:

### Path A — Live MCP Connection (Automatic inside Chat!)
1. User registers `apps/mcp` once in their AI assistant (Antigravity / Claude Desktop / Cursor / Windsurf).
2. User clicks **"Review via Chat"** in Web UI (or webhook puts PR into `status = 'awaiting_external_ai'`, or user runs `mergeguard review --chat-bridge`).
3. MergeGuard runs deterministic Context Graph + AST + static/OSV/`ast-grep` analysis, redacts secrets, and saves a `chat_relay_sessions` row containing:
   - `prompt_pack_md` (bounded numbered diff + context + strict JSON schema instructions)
   - `valid_lines_json` (for post-submission `422` validation)
4. Inside their normal chat window, the user says:
   > *"Check MergeGuard for pending reviews and review them."*
5. The chat assistant calls:
   - `mergeguard_list_pending_relays` -> finds pending PRs (OR `mergeguard_prepare_pr_review(repo, prNumber)` to start directly from chat without opening Web UI!)
   - `mergeguard_claim_relay_prompt` -> receives the complete context-engineered Prompt Pack matching the `ChatRelaySubmission` contract in [16-CANONICAL-CONTRACTS-AND-SCHEMAS.md](./16-CANONICAL-CONTRACTS-AND-SCHEMAS.md)
   - Assistant reasons over the code directly inside the normal chat!
   - `mergeguard_submit_relay_result` -> sends the structured `ChatRelaySubmission` JSON back to MergeGuard!
6. MergeGuard validates every line number, merges SARIF findings, persists `review_runs` + `review_comments`, renders Mermaid diagrams in Web UI, and publishes directly to GitHub if connected!

### Path B — Universal Web / CLI Copy-Paste Relay (Works With ANY Free Browser Chat)
1. In Web UI (`/reviews/[prId]` -> **"No-Key Chat Relay"** tab) or CLI (`mergeguard review --prompt-only`):
   - Click **"Copy Review Prompt Pack"** (already secret-redacted!).
   - Paste into ChatGPT, Claude, Gemini, or this chat window.
   - Paste the AI's JSON (or Markdown-fenced ```` ```json ````) reply into the **"Apply AI Response"** box (or `mergeguard apply-review --run <id>`).
   - MergeGuard runs `parseRelayResponse()`, validates diff lines, saves to DB, and posts to GitHub!

### Path C — Local Installed Agent CLI Bridge (`AgentCliProvider`)
- Opt-in adapter (`MERGEGUARD_AGENT_CLI=claude|codex|gemini`) that invokes the already-signed-in CLI via `execFile` (`shell: false`, strict timeout, stdin prompt pipe) to return structured JSON automatically in background workers!

---

## 3. Unified Diff Parser & Right-Side Line Validator (`packages/core/src/diff.ts`)

1. Parses raw unified diff per file (`@@ -oldStart,oldCount +newStart,newCount @@`).
2. Builds `validRightLines: Set<number>` (all `+` and ` ` context lines on the right side).
3. Formats numbered diff lines (`+  42 | const ok = ...`) so any AI backend references exact right-side line numbers.
4. Filters out lockfiles, binaries, generated files, and `.mergeguard.yaml` `path_filters`.
5. Validates returned findings: if a finding cites a line outside `validRightLines`, moves it to `unanchoredFindings` in the Walkthrough summary so zero findings are dropped and zero `422` errors hit GitHub.

---

## 4. Two-Stage AI Review Pipeline (`packages/core/src/reviewPipeline.ts`)

### Stage 1 — Walkthrough, Cohorts, Diagram, Risk & Attack Surface
- Generates `summaryMd`, logical `fileGroups` cohorts, auto-selected Mermaid diagram (`sequenceDiagram`, `flowchart`, `erDiagram`, `classDiagram`), `effortScore` (`1–5`), `mergeRisk` (`Minimal`–`Critical`), optional `poem`, `slopAssessment`, and `attackSurface` delta.

### Stage 2 — Line-by-Line Findings, One-Click Suggestions & AI Agent Prompts
- Each finding includes:
  - `path`, `line`, `endLine`, `severity` (`critical|high|medium|low|nit`), `category`
  - `title`, `bodyMd`
  - `suggestionCode`: exact drop-in replacement lines for GitHub ```` ```suggestion ````
  - `aiAgentPrompt`: crisp, copy-pasteable engineering prompt containing file path, line, invariant broken, and test requirement so the developer can hand the fix straight to any coding agent!
- Applies `.mergeguard.yaml` `reviews.profile` (`essential | balanced | assertive`) and deduplicates against static/SARIF findings.

---

## 5. Multi-Agent Verification, Incremental Rebases & Duplicate Suppression

### A. Dynamic Review Planner (`fast` tier)
Before Stage 2 inspects diff hunks, a lightweight Planner evaluates changed file paths, labels, and Attack Surface Delta to create a structured **Review Checklist** (e.g., *"Verify migration rollback SQL; trace callers of `verifyToken`; check OSV lockfile diff"*). This steers Stage 2 away from generic commentary toward high-risk invariants.

### B. Stage 3 Independent Critic / Verifier Pass (`packages/core/src/critic.ts`)
To prevent hallucinations and self-confirmation bias, candidate comments from Stage 2 are audited in an **independent context window** (without inheriting Stage 2's chain-of-thought) against 4 deterministic + AI checks:
1. **Symbol & Line Reality Check:** Does the cited variable, method, or file path exist in the diff hunk / Code Graph excerpt?
2. **Guideline Compliance:** Does the finding contradict any active repo `learning` or `path_instruction`?
3. **Actionability Gate:** Rejects vague praise/restatement or low-confidence (`< 0.70`) speculation.
4. **Deduplication:** Drops any candidate matching an open `review_comments.fingerprint` on the PR.
Dropped findings increment `review_runs.critic_dropped_count` for observability in `/analytics`.

### C. Incremental Commits, Force-Push/Rebase Safety & Auto-Resolution
When a PR updates (`synchronize`) with an existing `last_reviewed_sha`:
1. Call `gitHost.compareCommits(repo, lastReviewedSha, headSha)`.
2. **If `status === "ahead"` (Normal Incremental Push):**
   - Review **only** the delta commits `lastReviewedSha..headSha`.
   - Inspect open `review_comments` touching files modified in the delta: if the flagged lines were fixed cleanly, auto-resolve the thread (`resolveThread`) and update `status = "resolved"`.
3. **If `status === "diverged"` or `404` (Rebase / Squash / Force-Push):**
   - Do **not** diff `lastReviewedSha..headSha` (which pulls in unrelated `main` history).
   - Fall back safely to the full PR diff (`baseBranch...headSha`) while suppressing duplicate re-posts using `review_comments.fingerprint`.
4. Update `pull_requests.last_reviewed_sha = headSha` only after review completion.

---

## 6. Walkthrough Formatting, Change-Stack Ordering & Comment Buckets

To maximize developer speed and avoid flooding inline PR threads:

1. **Collapsible Walkthrough & Dependency-Ordered "Change Stack":**
   - Wrap the Walkthrough in `<details>` (honoring `.mergeguard.yaml` `reviews.collapse_walkthrough`, default collapsible for clean PRs).
   - Order files in the Walkthrough **by architectural dependency / reading order** (*Schema/Types -> Core Domain -> DB/Storage -> API Routes -> UI -> Tests*) rather than alphabetical filenames.
2. **Four Explicit Comment Buckets (`commentBucket`):**
   - **`inline` (Actionable Bug/Security/Logic):** Posted directly on valid right-side diff lines with native ```` ```suggestion ```` patches + copyable **AI Agent Handoff Prompt**.
   - **`outside_diff_range`:** Issues detected by the AST Code Graph in adjacent untouched lines or downstream caller files that GitHub forbids posting inline (`422`). Grouped under an explicit **"Outside Diff Range Comments"** section in the review summary so critical cross-file breakages are never lost!
   - **`nitpick`:** Minor style, naming, or polish suggestions placed inside a collapsible **`<details><summary>Nitpick comments</summary>`** section (`balanced`/`assertive` profiles; suppressed under `essential`/`quiet`).
   - **Duplicate Consolidation:** Repeated patterns sharing a category/rule across multiple lines are grouped cleanly rather than spamming redundant inline threads.
