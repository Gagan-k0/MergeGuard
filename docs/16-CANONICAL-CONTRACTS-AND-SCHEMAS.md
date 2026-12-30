# 16 — Canonical TypeScript Contracts, Ports & JSON Schemas

This document is the **single source of truth** for shared TypeScript interfaces, deterministic ID helpers, `StorageRepository` / `AiInferenceEngine` / `GitHostAdapter` ports, and JSON payload schemas across all `packages/*` and `apps/*`.

> **Node 24 Erasable TypeScript Rule:** All types below use `type`, `interface`, and `as const` arrays/objects (zero `enum`, zero `namespace`, zero parameter properties). Always import types with `import type`.

---

## 1. Deterministic URL-Safe ID Helpers (`packages/core/src/ids.ts`)

Never embed raw `/` or `#` inside primary keys or URL path params (prevents Next.js/proxy `%2F` normalization bugs and `#` browser fragment truncation):

```ts
import { createHash } from "node:crypto";

export const GIT_PROVIDERS = ["github", "gitlab", "bitbucket", "azure"] as const;
export type GitProvider = (typeof GIT_PROVIDERS)[number];

/** Generates URL-safe deterministic repo ID: "repo_<16hex>" */
export function makeRepoId(provider: GitProvider, fullName: string): string {
  const normalized = `${provider}:${fullName.trim().toLowerCase()}`;
  const digest = createHash("sha256").update(normalized).digest("hex").slice(0, 16);
  return `repo_${digest}`;
}

/** Generates URL-safe deterministic PR ID: "pr_<16hex>" */
export function makePrId(provider: GitProvider, fullName: string, number: number): string {
  const normalized = `${provider}:${fullName.trim().toLowerCase()}#${number}`;
  const digest = createHash("sha256").update(normalized).digest("hex").slice(0, 16);
  return `pr_${digest}`;
}
```

---

## 2. Core Domain & Triage Contracts (`packages/core/src/types.ts`)

```ts
export const PRIORITY_TIERS = ["P0", "P1", "P2", "P3"] as const;
export type PriorityTier = (typeof PRIORITY_TIERS)[number];

export const WORKFLOW_STATES = [
  "blocked_by_ci",
  "waiting_on_author",
  "ready_to_merge",
  "awaiting_review",
] as const;
export type WorkflowState = (typeof WORKFLOW_STATES)[number];

export const SEVERITIES = ["critical", "high", "medium", "low", "nit"] as const;
export type FindingSeverity = (typeof SEVERITIES)[number];

export const FINDING_CATEGORIES = [
  "bug",
  "security",
  "performance",
  "concurrency",
  "maintainability",
  "testing",
  "style",
] as const;
export type FindingCategory = (typeof FINDING_CATEGORIES)[number];

export type CiStatus = "success" | "failure" | "pending" | "neutral";
export type MergeableState = "clean" | "dirty" | "blocked" | "unknown";
export type ReviewDecision = "APPROVED" | "CHANGES_REQUESTED" | "REVIEW_REQUIRED" | "NONE";
export type ExternalIssuePriority = "urgent" | "high" | "medium" | "low" | "none";
export type PrLifecycleState = "open" | "closed" | "merged";

export interface ReasoningItem {
  factor: string;
  points: number;
  detail: string;
}

export interface PrReasoning {
  baseScore: number;
  rawScore: number;
  cappedByExternalGate: boolean;
  autoPriority: PriorityTier;
  effectivePriority: PriorityTier;
  manualOverride: PriorityTier | null;
  factors: ReasoningItem[];
  summary: string;
}

export interface PrInput {
  id: string; // makePrId(provider, repo, number)
  repoId: string; // makeRepoId(provider, repo)
  provider: GitProvider;
  repo: string; // "owner/repo"
  number: number;
  title: string;
  body: string;
  author: string;
  url: string;
  headSha: string;
  baseBranch: string;
  headBranch: string;
  isDraft: boolean;
  state: PrLifecycleState;
  ciStatus: CiStatus;
  mergeableState: MergeableState;
  reviewDecision: ReviewDecision;
  requestedReviewers: string[];
  labels: string[];
  changedFiles: string[];
  filesChangedCount: number;
  additions: number;
  deletions: number;
  riskFlags: string[];
  externalIssueProvider: "github" | "jira" | "linear" | null;
  externalIssueKey: string | null;
  externalIssueTitle: string | null;
  externalIssuePriority: ExternalIssuePriority;
  blockedPrsCount: number;
  slopScore: number;
  source: "demo" | GitProvider;
  reviewsPaused: boolean;
  lastReviewedSha: string | null;
  processedWalkthroughActions: string[];
  updatedAt: string; // ISO-8601
}

export interface PrRecord extends PrInput {
  workflowState: WorkflowState;
  nextAction: string;
  requiresAction: boolean;
  score: number;
  autoPriority: PriorityTier;
  priority: PriorityTier;
  manualPriorityOverride: PriorityTier | null;
  reasoning: PrReasoning;
}

export interface TriageSummary {
  total: number;
  requiresAction: number;
  byPriority: Record<PriorityTier, number>;
  byWorkflowState: Record<WorkflowState, number>;
  repos: string[];
}
```

---

## 3. Diff, Review, Pre-Merge, Security & Relay Contracts

```ts
export interface DiffHunk {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  lines: Array<{
    type: "context" | "add" | "delete";
    oldLine: number | null;
    newLine: number | null;
    content: string;
  }>;
}

export interface ParsedDiffFile {
  path: string;
  oldPath: string | null;
  status: "added" | "modified" | "deleted" | "renamed";
  isBinary: boolean;
  additions: number;
  deletions: number;
  hunks: DiffHunk[];
  validRightLines: number[]; // serialized-safe array (convert to Set at runtime)
  addedLines: number[];
}

export interface FileGroupCohort {
  cohort: string;
  files: Array<{ path: string; changeSummary: string }>;
}

export interface AttackSurfaceDelta {
  newEndpoints: string[];
  modifiedAuthBoundaries: string[];
  newExternalSinks: string[];
  blastRadiusTier: "low" | "moderate" | "high" | "critical";
  summary: string;
}

export interface SlopAssessment {
  score: number; // 0..100
  tier: "clean" | "moderate" | "high";
  signals: Array<{ kind: string; detail: string; files: string[] }>;
}

export type CommentBucket = "inline" | "outside_diff_range" | "nitpick";

export interface ReviewCommentInput {
  path: string;
  line: number;
  endLine?: number | null;
  severity: FindingSeverity;
  category: FindingCategory;
  sourceTool: string;
  title: string;
  bodyMd: string;
  suggestionCode?: string | null;
  aiAgentPrompt?: string | null;
  commentBucket?: CommentBucket;
}

export interface ReviewCommentRecord extends ReviewCommentInput {
  id: string;
  reviewRunId: string;
  prId: string;
  externalCommentId: string | null;
  side: "RIGHT";
  commentBucket: CommentBucket;
  fingerprint: string;
  verifiedByCritic: boolean;
  criticConfidence: number;
  externalIssueKey: string | null;
  status: "open" | "resolved" | "applied" | "dismissed";
  createdAt: string;
}

export interface CodingPlanRecord {
  id: string;
  repoId: string;
  issueProvider: "github" | "jira" | "linear" | "manual";
  issueKey: string | null;
  title: string;
  planMd: string;
  impactedFiles: Array<{ path: string; reason: string }>;
  phases: Array<{ title: string; tasks: string[]; acceptanceCriteria: string[] }>;
  agentPrompt: string;
  version: number;
  status: "draft" | "approved" | "handed_off" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRunRecord {
  id: string;
  prId: string;
  repo: string;
  prNumber: number;
  commitSha: string;
  baseSha: string | null;
  triggerType: "webhook" | "manual" | "chat" | "cli" | "mcp" | "demo";
  reviewMode: "incremental" | "full";
  status: "queued" | "running" | "awaiting_external_ai" | "completed" | "failed";
  provider: string;
  model: string;
  summaryMd: string;
  walkthrough: FileGroupCohort[];
  diagramType: "sequenceDiagram" | "flowchart" | "erDiagram" | "classDiagram" | null;
  diagramMermaid: string | null;
  effortScore: number | null; // 1..5
  mergeRisk: "Minimal" | "Low" | "Medium" | "High" | "Critical" | null;
  slopAssessment: SlopAssessment | null;
  attackSurface: AttackSurfaceDelta | null;
  externalSummaryCommentId: string | null;
  promptTokens: number;
  completionTokens: number;
  criticDroppedCount: number;
  durationMs: number;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}
```

---

## 4. Canonical Zero-Key Chat Bridge JSON Schema (`ChatRelaySubmission`)

Whenever `apps/mcp` (`mergeguard_claim_relay_prompt`), `apps/cli` (`mergeguard review --prompt-only`), or Web UI (`/reviews/[prId]` **No-Key Chat Relay**) generates a Prompt Pack, it instructs the user's normal chat assistant (Antigravity, Claude, ChatGPT, Gemini, Cursor) to return **one JSON object** matching `ChatRelaySubmission`:

```ts
export interface ChatRelaySubmission {
  walkthrough: {
    summaryMd: string;
    fileGroups: FileGroupCohort[];
    diagramType: "sequenceDiagram" | "flowchart" | "erDiagram" | "classDiagram" | null;
    diagramMermaid: string | null;
    effortScore: 1 | 2 | 3 | 4 | 5;
    mergeRisk: "Minimal" | "Low" | "Medium" | "High" | "Critical";
    poem?: string | null;
  };
  comments: Array<{
    path: string;
    line: number;
    endLine?: number | null;
    severity: FindingSeverity;
    category: FindingCategory;
    title: string;
    bodyMd: string;
    suggestionCode?: string | null;
    aiAgentPrompt?: string | null;
  }>;
  preMergeCustomChecks?: Array<{
    checkName: string;
    status: "pass" | "warn" | "fail";
    summary: string;
  }>;
}
```

> **Forgiving Parser (`parseRelayResponse`):** Accepts raw JSON OR JSON inside a ```` ```json ... ``` ```` markdown fence, validates required fields with defaults (`effortScore` clamped `1..5`, invalid lines moved to `unanchoredFindings` in `summaryMd` instead of throwing away findings!).

---

## 5. Core Ports (`StorageRepository` & `AiInferenceEngine`)

```ts
export interface AiInferenceRequest {
  tier: "fast" | "deep";
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  jsonSchema?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface AiInferenceResponse {
  content: string;
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
}

export interface AiInferenceEngine {
  readonly name: string;
  complete(req: AiInferenceRequest): Promise<AiInferenceResponse>;
}

export interface StorageRepository {
  ensureSeeded(): void;
  resetDemoData(): void;
  listPrs(filters?: {
    priority?: PriorityTier | "ALL";
    workflowState?: WorkflowState | "ALL";
    repo?: string | "ALL";
    requiresAction?: boolean;
    q?: string;
  }): { prs: PrRecord[]; summary: TriageSummary };
  getPrById(prId: string): PrRecord | null;
  upsertPrs(inputs: PrInput[]): PrRecord[];
  setManualOverride(prId: string, override: PriorityTier | null, actorId?: string): PrRecord | null;
  // Additional repository slices: repos, reviews, relaySessions, preMergeChecks,
  // learnings, codeGraph, semanticChunks, securityScans, reports, auditLogs, users, jobQueue
}
```

> **Cross-Database Rule:** All timestamps passed to SQL queries MUST be generated as ISO-8601 UTC strings from Node (`new Date().toISOString()`) rather than SQL dialect helpers (`datetime('now')` vs `NOW()`), ensuring `SqliteStorageRepository` and `PostgresStorageRepository` share identical semantics.
