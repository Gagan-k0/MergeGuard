# 15 — GitHub Repository Setup & Open-Source Project Management (`Gagan-k0/MergeGuard`)

This document defines the exact GitHub administration, branch protection, issue/milestone management, CI/CD automation, and release workflow for **`https://github.com/Gagan-k0/MergeGuard`**.

---

## 1. Repository Files Already Included

| File | Purpose |
|---|---|
| `LICENSE` + `NOTICE` | Apache License 2.0 legal notice and attribution |
| `.gitignore` + `.gitattributes` | Ignores secrets/DBs/build outputs; enforces consistent LF line endings |
| `CODE_OF_CONDUCT.md` | Contributor Covenant v2.1 community standards |
| `CONTRIBUTING.md` | Branching, Conventional Commits, ADR rules, PR checklist |
| `SECURITY.md` | Threat model summary & private advisory disclosure workflow |
| `CHANGELOG.md` + `ROADMAP.md` | Version changelog & `M0`–`M8` milestone status tracker |
| `.github/CODEOWNERS` | Auto-requests review from `@Gagan-k0` on core/docs/CI paths |
| `.github/dependabot.yml` | Weekly automated dependency updates for `npm` & `github-actions` |
| `.github/ISSUE_TEMPLATE/*` | Structured `Feature Epic`, `Bug Report`, `Documentation`, and `config.yml` (disables blank issues & routes security to private advisories) |
| `.github/PULL_REQUEST_TEMPLATE.md` | Enforces spec alignment, erasable TS, security & test checklist |
| `.github/labels.json` | Standard labels (`phase-0`..`phase-8`, `zero-key-ai`, `security`, `triage`, `good first issue`, `help wanted`) |
| `.github/workflows/ci.yml` | Runs `node scripts/check-docs.mjs` immediately + monorepo `typecheck`, `test`, `lint`, `build` as packages arrive |
| `.github/workflows/pr-hygiene.yml` | Enforces Conventional Commit PR titles |
| `.github/workflows/release.yml` | Publishes GitHub Releases automatically on `v*.*.*` tags |

---

## 2. Recommended GitHub Settings Checklist (One-Time UI Setup by `@Gagan-k0`)

Apply these settings in `https://github.com/Gagan-k0/MergeGuard/settings`:

1. **General Features:**
   - Enable **Issues**, **Discussions** (for community Q&A & setup help), and **Preserve this repository** / **Allow squash merging** (recommended default so `main` history stays linear and clean).
   - Enable **Automatically delete head branches** after PR merge.
2. **Branch Protection / Ruleset on `main` (`Settings -> Rules -> Rulesets -> New branch ruleset`):**
   - **Target branch:** `Default` (`main`).
   - **Require a pull request before merging:** `1` required approval (for external contributors; maintainer bypass allowed when needed for emergencies).
   - **Require status checks to pass:** Select `Docs, Links & Secret Hygiene` (`ci.yml`) and `Validate Conventional PR Title` (`pr-hygiene.yml`), plus `Typecheck, Test, Lint & Build` once Phase 0 lands `package.json`.
   - **Block force pushes** & **Restrict deletions**.
3. **Security (`Settings -> Code security`):**
   - Enable **Private vulnerability reporting**.
   - Enable **Dependabot alerts** and **Dependabot security updates**.
   - Enable **Secret scanning** & **Push protection**.

---

## 3. Managing Work via Issues, Labels, Milestones & Projects

### A. Milestones (`M0` -> `M8`)
Create milestones matching [ROADMAP.md](../ROADMAP.md):
- `M0: Architecture, Docs & Repo Setup` *(Completed)*
- `M1: Core, DB, Triage & Config`
- `M2: Code Graph, Zero-Key AI & Review Pipeline`
- `M3: Static Tools, ast-grep, OSV & Pre-Merge Gates`
- `M4: GitHub App, Webhooks, Reverse Tunnel & Worker`
- `M5: Web Console, RBAC, Audit & Reports`
- `M6: CLI, Agent Skills, VS Code & Bidirectional MCP`
- `M7: Multi-Host, Issue Trackers & ChatOps`
- `M8: Docker Self-Hosting, Postgres & Eval Suite`

### B. Syncing Standard Labels (Optional CLI Command with `gh`)
Once GitHub CLI (`gh`) is installed and authenticated:
```powershell
$labels = Get-Content .github/labels.json | ConvertFrom-Json
foreach ($l in $labels) {
  gh label create $l.name --color $l.color --description $l.description --force
}
```

### C. GitHub Projects Board Columns
Use a 5-column Kanban board linked to `Gagan-k0/MergeGuard`:
`Backlog` -> `Spec Ready` -> `In Progress` -> `In Review (CI + Dogfood)` -> `Done`

---

## 4. Day-to-Day Developer & AI Agent Workflow

Every developer and AI agent working on MergeGuard **must follow this exact loop**:

1. **Pick an Issue & Milestone:** Assign the GitHub issue (e.g., `#12 [feat]: Implement Phase 1 diff parser`).
2. **Branch from Updated `main`:**
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/phase-1-core-diff
   ```
3. **Implement & Test Locally:**
   - Follow specs in `docs/`.
   - Run `node scripts/check-docs.mjs` (and `npm test`, `npm run typecheck`, `npm --workspace=apps/web run lint`, `npm run build` once workspace packages exist).
4. **Atomic Conventional Commits:**
   ```powershell
   git add <files>
   git commit -m "feat(core): implement unified diff parser and line validator"
   ```
5. **Open Pull Request -> Merge:**
   - Fill out `.github/PULL_REQUEST_TEMPLATE.md` (`Refs: #12`).
   - Wait for GitHub Actions CI (`ci.yml` + `pr-hygiene.yml`) — and once Phase 4 is live, **dogfood MergeGuard on its own PRs**!
   - Squash & merge into `main`, delete the feature branch, update [ROADMAP.md](../ROADMAP.md) & [CHANGELOG.md](../CHANGELOG.md).

---

## 5. Release Process (`SemVer`)

1. Update `CHANGELOG.md` (move `[Unreleased]` entries under `[v0.X.0] - YYYY-MM-DD`).
2. Verify all CI checks pass on `main`.
3. Tag and push release:
   ```powershell
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin v0.1.0
   ```
   `.github/workflows/release.yml` runs `scripts/check-docs.mjs` and creates the GitHub Release automatically.
