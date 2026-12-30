# 14 — Complete User Setup & Onboarding Guide

This guide walks any real user or team through setting up **MergeGuard** from scratch—starting with **Zero Paid API Keys** in 2 minutes and scaling all the way to full GitHub App webhooks, Slack reports, VS Code diagnostics, and Docker self-hosting.

---

## 1. Prerequisites

- **Node.js `v24+`** (`v24.16.0` verified — includes built-in SQLite; no C++ compiler needed)
- **Git `v2.30+`**
- **Optional (choose any 1 AI mode below):**
  - *Zero-Key Normal Chat Mode:* Any AI chat you already use (Antigravity, Claude, ChatGPT, Gemini, Cursor) — **no API key needed!**
  - *Zero-Key Local Model Mode:* [Ollama](https://ollama.com) installed locally (`ollama pull qwen2.5-coder:7b`)
  - *Zero-Key Local Agent CLI Mode:* Locally signed-in `claude`, `codex`, `gemini`, or `opencode` CLI
  - *Cloud API Mode:* A Gemini, OpenAI, Anthropic, or OpenRouter API key

---

## 2. 60-Second Local Installation

```powershell
git clone https://github.com/Gagan-k0/MergeGuard.git
cd MergeGuard
npm install
Copy-Item .env.example .env.local
```

Or run the interactive setup wizard (available once Phase 6 is built):
```powershell
npx mergeguard init
```

Start the Web Console:
```powershell
npm run dev
```
Open `http://localhost:3000`:
- Works **immediately offline** with seeded multi-repo demo PRs, Walkthroughs, Mermaid diagrams, Triage scores, Pre-Merge checks, and Learnings!
- Visit `/setup` anytime for an interactive configuration checklist.

---

## 3. Choosing Your AI Review Mode (No Paid Keys Required!)

### Option A — Normal Chat Mode (Zero API Key — Recommended for Interactive Use)
Connect MergeGuard to the AI chat you are already chatting in!

1. **Via MCP Server (Automatic inside Antigravity / Claude Desktop / Cursor / Windsurf):**
   Add MergeGuard to your chat assistant's MCP config:
   ```json
   {
     "mcpServers": {
       "mergeguard": {
         "command": "node",
         "args": ["C:/Users/lenovo/Desktop/reverse engener/MergeGuard/apps/mcp/src/index.ts"]
       }
     }
   }
   ```
   Then trigger a review in the Web UI (or CLI `mergeguard review --chat-bridge`) and simply type in your normal chat:
   > *"Check MergeGuard for pending reviews and review them."*
   Your chat assistant reads the redacted diff + Code Graph context, performs the review, and writes the validated findings directly back into MergeGuard!

2. **Via Web / CLI Copy-Paste Relay (Works With ANY Browser Chat):**
   - Click **"Run Review (No-Key Chat Relay)"** on any PR -> click **"Copy Context Prompt Pack"**.
   - Paste into ChatGPT, Claude, Gemini, or Antigravity -> copy the AI reply -> paste into **"Apply AI Response"**.
   - MergeGuard validates every line number and posts the review cleanly.

### Option B — 100% Private Local AI via Ollama (Zero Cost, Fully Automated)
```powershell
ollama pull qwen2.5-coder:7b
```
Ensure Ollama is running (`http://127.0.0.1:11434`). MergeGuard auto-detects Ollama when no cloud key is set, or set `MERGEGUARD_LLM_PROVIDER=ollama` in `.env.local`.

### Option C — Installed Coding-Agent CLI Bridge (Zero Extra API Key)
If you already have `claude`, `codex`, or `gemini` CLI authenticated on your machine:
```dotenv
MERGEGUARD_LLM_PROVIDER=agent_cli
MERGEGUARD_AGENT_CLI=claude
MERGEGUARD_ALLOW_AGENT_CLI=true
```

### Option D — Unattended Cloud LLM API Keys (Optional)
Add any of the following in `.env.local` for fast cloud webhook automation:
```dotenv
MERGEGUARD_LLM_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
```
*(Also supports `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OPENROUTER_API_KEY` via `openai_compatible`.)*

---

## 4. Connecting Your GitHub Repositories

### Mode 1 — Quick 2-Minute GitHub PAT Setup (Local / On-Demand Sync)
1. Create a fine-grained Personal Access Token (read-only `Pull requests`, `Contents`, `Checks`, `Issues` — add write `Pull requests` only if you want MergeGuard to post PR comments).
2. Put `GITHUB_TOKEN=github_pat_...` in `.env.local`.
3. Open `http://localhost:3000`, enter `owner/repo` (e.g., `Gagan-k0/MergeGuard`), and click **Sync Repo**.

### Mode 2 — Full Automated Bot (GitHub App + Webhooks + Reverse Tunnel)
1. Create a GitHub App (`Settings -> Developer settings -> GitHub Apps -> New GitHub App`):
   - **Permissions:** `Pull requests: Read & write`, `Checks: Read & write`, `Contents: Read-only`, `Issues: Read & write`, `Metadata: Read-only`.
   - **Subscribe to events:** `Pull request`, `Pull request review comment`, `Issue comment`, `Check run`.
2. Add `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, and `GITHUB_WEBHOOK_SECRET` to `.env.local`.
3. Running locally behind NAT/firewall? Start the built-in **Reverse Tunnel** and background **Worker**:
   ```powershell
   npm run worker
   npx mergeguard tunnel --target http://127.0.0.1:3000/api/webhooks/github
   ```
   Paste the printed tunnel URL into your GitHub App's **Webhook URL** field!

---

## 5. Adding Repository Configuration (`.mergeguard.yaml`)

Drop `.mergeguard.yaml` into the root of any repo (or keep your existing `.coderabbit.yaml` — MergeGuard reads it automatically!):

```yaml
version: 1
reviews:
  profile: "balanced"
  sequence_diagrams: true
  slop_detection: true
  path_filters:
    - "!dist/**"
    - "!*.lock"
  path_instructions:
    - path: "src/auth/**"
      instructions: "Verify strict token validation and constant-time secret checks."
pre_merge_checks:
  docstrings:
    mode: "warning"
    threshold: 80
  security_gate:
    mode: "error"
```

---

## 6. Installing Local CLI, Coding Agent Skill & VS Code Extension

- **CLI Global Link:** `npm link --workspace=apps/cli` -> run `mergeguard review --agent` in any git repo before committing!
- **VS Code / Cursor Extension:** Open `apps/vscode-ext` -> press `F5` (or install packaged `.vsix`) -> run `MergeGuard: Review Uncommitted Changes`.
- **Docker Self-Hosting (Team Mode with RBAC + Postgres + Sandbox):**
  ```powershell
  docker compose -f deploy/docker-compose.yml up -d
  ```
  Enable team login & RBAC by setting `MERGEGUARD_AUTH_MODE=oidc` (or GitHub OAuth) in `.env.local`.
