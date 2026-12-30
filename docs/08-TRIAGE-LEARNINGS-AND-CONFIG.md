# 08 — PR Triage Engine, 4-Layer Config Hierarchy & Adaptive Learnings

## 1. Deterministic Cross-Repo PR Triage Engine (`packages/core/src/triage.ts`)

### A. Workflow State Classifier (Exact Precedence Order)

| Precedence | Condition | `workflowState` | `nextAction` | `requiresAction` |
|---|---|---|---|---|
| 1 | `ciStatus === "failure"` | `blocked_by_ci` | `"Author: fix failing CI"` | `true` |
| 2 | `isDraft === true` | `waiting_on_author` | `"Author: mark PR ready for review"` | `false` |
| 3 | `mergeableState === "dirty"` | `waiting_on_author` | `"Author: resolve merge conflicts"` | `true` |
| 4 | `reviewDecision === "CHANGES_REQUESTED"` | `waiting_on_author` | `"Author: address review feedback"` | `true` |
| 5 | `reviewDecision === "APPROVED" && ciStatus === "success" && mergeableState === "clean"` | `ready_to_merge` | `"Merge PR"` | `true` |
| 6 | *(fallback)* | `awaiting_review` | `"Reviewer: review PR"` | `ciStatus !== "pending"` |

### B. Explainable `P0`–`P3` Scoring Model
Start with `baseScore = 10`, add observable weights, clamp `[0, 100]`:
- **External Issue Urgency:** `urgent` (`+45`), `high` (`+30`), `medium` (`+15`), `low` (`+5`), `none` (`0`).
- **Labels (cap `+35` total):** `security`/`vulnerability`/`cve` (`+25`), `hotfix`/`incident`/`p0` (`+20`), `bug`/`regression` (`+10`), `breaking-change` (`+10`).
- **Critical Paths (`+15`):** matches `auth|login|session|token|jwt|oauth|rbac|permission|security|payment|billing|stripe|checkout|ledger|migration|\.sql|prisma/migrations|drizzle|\.github/workflows|terraform|dockerfile|k8s|helm`.
- **Blast Radius:** `large` (`additions + deletions >= 500 || filesChangedCount >= 15`) -> `+15`; `medium` (`>= 150 || >= 6`) -> `+8`.
- **Protected Target Branch (`+5`):** `baseBranch` in `["main", "master", "production", "prod"]`.
- **Downstream Blockers:** `+min(blockedPrsCount * 10, 25)`.
- **Draft Dampener:** `isDraft === true` -> `-15`.

### C. Thresholds, External-Evidence Gate & Manual Override
- `score >= 80` -> `P0`, `>= 55` -> `P1`, `>= 30` -> `P2`, `< 30` -> `P3`.
- **External-Evidence Gate:** Automatic `P0` requires `externalIssuePriority === "urgent" || externalIssuePriority === "high"`. Without external urgent/high evidence, `autoPriority` caps at **`P1`** with `cappedByExternalGate = true` and an explicit `external_evidence_gate` factor.
- **Manual Override:** `priority = manualPriorityOverride ?? autoPriority` (retains `autoPriority`, `score`, and writes an immutable `audit_logs` entry!).

---

## 2. 4-Layer Enterprise & Self-Hosted Config Hierarchy (`packages/core/src/rules.ts`)

Matches full enterprise configuration precedence cleanly (Lowest -> Highest):
1. **Built-In Schema Defaults**
2. **Instance Environment YAML (`MERGEGUARD_YAML_CONFIG`)** + **Web UI Overrides (`repositories.ui_overrides_json`)**
3. **Central Organization Config Repo** (`<org>/mergeguard-config:.mergeguard.yaml` or `<org>/.github:.mergeguard.yaml`)
4. **Repository Config File:** `.mergeguard.yaml` (or `.mergeguard.config.ts` / `.coderabbit.yaml` compatibility import!) + `.mergeguard/pre-merge-checks/*.yaml`
5. **Auto-Discovered Coding Agent Guidelines:** `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.github/copilot-instructions.md` (combined safely inside token budget).

> **Drop-In `.coderabbit.yaml` Migration Helper:** If a repository already contains `.coderabbit.yaml` and no `.mergeguard.yaml`, MergeGuard parses compatible keys (`reviews.profile`, `path_filters`, `path_instructions`, `pre_merge_checks`, `knowledge_base`) automatically so teams migrate in 0 seconds!

---

## 3. Adaptive Learnings & Knowledge Base Coverage

1. **Auto-Capture:** Conversational feedback in PR threads triggers `extractLearningFromReply()` -> persisted in `learnings` (`repo` vs `org` scope, confidence, source link).
2. **Coverage Tracking:** Every review run increments `usage_count` and `last_used_at` on matched learnings and records which `path_instructions` applied — surfaced in `/learnings` and `/api/v1/learnings` + `/analytics`.
