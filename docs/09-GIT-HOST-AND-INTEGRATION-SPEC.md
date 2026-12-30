# 09 — Multi-Host Git Adapters, Reverse Tunnel, Trackers & ChatOps Integrations

## 1. Unified `GitHostAdapter` Interface (`packages/git-hosts`)

```ts
export interface GitHostAdapter {
  readonly provider: "github" | "gitlab" | "bitbucket" | "azure";
  verifyWebhook(headers: Record<string, string | undefined>, rawBody: string): boolean;
  parseWebhookEvent(headers: Record<string, string | undefined>, payload: unknown): NormalizedGitEvent | null;
  listOpenPrs(repoFullName: string, limit?: number): Promise<PrInput[]>;
  compareCommits(repoFullName: string, baseSha: string, headSha: string): Promise<"ahead" | "diverged" | "identical" | "unknown">;
  getPrDiff(repoFullName: string, prNumber: number): Promise<string>;
  getFileContent(repoFullName: string, filePath: string, ref: string): Promise<string | null>;
  getFailedCiLogs(repoFullName: string, headSha: string): Promise<string | null>;
  upsertWalkthroughComment(repoFullName: string, prNumber: number, bodyMd: string, existingCommentId?: string): Promise<string>;
  publishReviewComments(repoFullName: string, prNumber: number, commitSha: string, comments: PublishCommentInput[], verdict: "COMMENT" | "REQUEST_CHANGES"): Promise<PublishedCommentResult[]>;
  replyToComment(repoFullName: string, prNumber: number, commentId: string, bodyMd: string): Promise<string>;
  resolveThread(repoFullName: string, threadId: string): Promise<boolean>;
  publishPreMergeCheck(repoFullName: string, commitSha: string, check: PreMergeCheckPayload): Promise<string>;
}
```

### Supported Git Platforms (100% Free)
1. **GitHub & GitHub Enterprise Server (`GITHUB_API_URL`):**
   - Auth: GitHub App (`RS256` JWT via `node:crypto`) or `GITHUB_TOKEN` PAT, `X-Hub-Signature-256` verification.
   - **Large PR Diff Fallback:** Request `Accept: application/vnd.github.v3.diff`; if GitHub returns `406 Not Acceptable` (>300 files / >20k diff lines), paginate `GET /pulls/{n}/files?per_page=100` and assemble per-file patches cleanly.
   - **Multi-Line Review Comment Mapping:** Map internal `{ path, line, endLine }` to GitHub's `POST /pulls/{n}/reviews`: single-line uses `{ path, line, side: "RIGHT", body }`; multi-line (`endLine > line`) uses `{ path, start_line: line, start_side: "RIGHT", line: endLine, side: "RIGHT", body }`. Any `422` unanchored item falls back into `<!-- mergeguard:walkthrough -->`.
   - Checks API (`POST /check-runs`) & GraphQL `resolveReviewThread` for `@mergeguard resolve`.
2. **GitLab (Cloud & Self-Managed):** `GITLAB_TOKEN`, `X-Gitlab-Token` timing-safe verification, Diff Discussions (`position` object), Commit Statuses.
3. **Bitbucket (Cloud & Data Center):** App Password / Token, `X-Hub-Signature` verification, inline comments, Build Statuses.
4. **Azure DevOps (PAT & Microsoft Entra ID):** PR Threads (`threadContext`), PR Statuses, Service Hooks.

---

## 2. Built-In Self-Hosted Reverse Tunnel (`mergeguard tunnel`)

Matches Enterprise Reverse Tunnel for private networks or developer laptops with **zero public IP / firewall openings**:
- Runs `mergeguard tunnel --target http://127.0.0.1:3000/api/webhooks/github --relay <wss-or-smee-url>`.
- Supports standard open-source Smee.io SSE relays, Cloudflare Tunnel (`cloudflared`), or MergeGuard's lightweight WebSocket relay protocol (`packages/git-hosts/src/tunnel.ts`).
- **Critical Invariant:** Forwards raw HTTP headers (`x-hub-signature-256`, `x-github-delivery`, `x-github-event`) and **exact unmodified raw UTF-8 payload bytes** so local `crypto.timingSafeEqual` HMAC verification never breaks!

---

## 3. Issue Trackers (`packages/integrations/src/trackers`)

- **GitHub Issues:** Parses `Fixes #123`; maps priority labels.
- **Jira (Cloud & Data Center):** Fetches acceptance criteria & priority; supports **Create Jira Issue from Review Comment**.
- **Linear:** GraphQL ticket fetch + priority mapping + **Create Linear Issue from Review Comment**.

---

## 4. ChatOps, Reports Delivery & Optional Web Search

1. **Slack Bot & Alerts:** Signed `/api/webhooks/slack` (`X-Slack-Signature` + 5-min replay check) for team Q&A + scheduled report delivery + critical `P0`/security alerts.
2. **Discord & Microsoft Teams:** Formatted Embed / Adaptive Card webhooks for scheduled digests and alerts.
3. **Email SMTP:** HTML + Markdown engineering reports.
4. **Knowledge Web Search (`knowledge_base.web_search`):** Optional documentation/CVE lookup adapter (DuckDuckGo HTML/API or configurable search endpoint) to verify newly added library APIs or deprecations during reviews.
