# 04 — Live Code Graph, Attack Surface Mapping, Semantic Index & AI Slop Detector (`packages/context`)

Vector RAG alone misses cross-file call sites, interface contracts, and security blast radii because callers share few keywords with callees. **MergeGuard** uses a **Live Structural Code Graph + Attack-Surface Mapper + Hybrid Semantic Index + 1:1 Context Budgeter**.

---

## 1. Live Structural Code Graph (`packages/context/src/graph.ts`)

1. **AST Language Extractors:**
   - **TypeScript / JavaScript:** Uses TypeScript Compiler API (`ts.createSourceFile` — fast, zero native binaries) to extract top-level declarations (`function`, `class`, `interface`, `type`, routes), `import`/`export` edges, `calls`/`extends`/`implements` edges, and `*.test.*` / `*.spec.*` `tests` edges.
   - **Python / Go / Java / Rust / Generic:** Deterministic AST/pattern extractors (with optional WASM `tree-sitter` plugins) capturing module imports, function/class definitions, and cross-file references.
2. **Content-Hash Incremental Updates:** Upserts `code_graph_nodes` and `code_graph_edges` keyed by `content_hash` so unchanged files skip re-indexing in `<1ms`.
3. **1–2 Hop Impacted Context (`queryImpactedContext`):**
   - **Callees / Types:** Definitions & signatures invoked by changed hunks.
   - **Callers:** Reverse `calls` traversal (`WHERE to_node_id = ?`) up to 2 hops so modified signatures/errors expose breaking callers.
   - **Sibling Tests:** Existing unit/integration test files covering modified modules.

---

## 2. Attack Surface Delta & Blast Radius Mapper (`packages/context/src/attackSurface.ts`)

Powering MergeGuard's free **Security Architecture Review** (matching enterprise security tiers):
1. Detects additions or modifications touching:
   - **HTTP / API Entry Points:** Next.js `route.ts`, Express/Fastify/Hono handlers, GraphQL resolvers, Flask/FastAPI `@app.route`, Go `http.HandleFunc`.
   - **Auth & Authorization Boundaries:** Middleware changes, JWT/session verification, RBAC role guards, CORS/CSRF config, webhook signature checks.
   - **Persistence & External Sinks:** SQL queries, raw file system writes, outbound `fetch` SSRF surfaces, subprocess invocations.
2. Outputs `AttackSurfaceDelta`:
   ```ts
   export interface AttackSurfaceDelta {
     newEndpoints: string[];
     modifiedAuthBoundaries: string[];
     newExternalSinks: string[];
     blastRadiusTier: "low" | "moderate" | "high" | "critical";
     summary: string;
   }
   ```
   Surfaced directly inside the PR Walkthrough & `/security` dashboard.

---

## 3. Hybrid Semantic Index, Knowledge Repos & External MCP Context

1. **Local Hybrid Search (`packages/context/src/semantic.ts`):**
   - Chunks docs, ADR markdown, runbooks, linked `knowledge_repositories`, and past PR walkthroughs (`max 1,200 chars`, `150 char` overlap).
   - Computes **BM25** term vectors (`tokens_json`) in SQLite for **100% offline zero-key retrieval**, optionally blended via Reciprocal Rank Fusion (RRF) with dense embeddings when configured.
2. **External MCP Context Consumer (`packages/integrations/src/mcpClient.ts`):**
   - Reads `knowledge_base.mcp_servers` from `.mergeguard.yaml` (e.g., Confluence, Notion, internal DB schema MCP).
   - Queries read-only MCP resources/tools matching changed module keywords or linked issue IDs and injects summarized results inside the `P3` context budget.
3. **Knowledge Base Coverage Telemetry:**
   - Tracks which `learnings` and `path_instructions` matched and were injected into each `review_run`, updating `learnings.usage_count` and `last_used_at` so `/analytics` reports true Knowledge Base ROI.

---

## 4. 1:1 Context Budgeter & Pre-Flight Secret Redactor (`packages/context/src/budgeter.ts`)

| Priority | Context Layer | Target Share | Rule |
|---|---|---|---|
| **P0** | Numbered PR Diff Hunks (noise/lockfiles excluded) | Core payload | Chunked `<= 24k chars` per batch |
| **P0** | 4-Tier Repo Config (`path_instructions`, `AGENTS.md`/`CLAUDE.md`) + Active `learnings` | Up to 25% | Top 15 matching learnings by confidence |
| **P1** | Static/SARIF/OSV findings + Attack Surface Delta + Linked Jira/Linear/GitHub Issue | Up to 20% | Issue truncated safely to 1,500 chars |
| **P2** | Live Code Graph callers, callees, and sibling tests | Up to 35% | Ranked by hop distance + symbol overlap |
| **P3** | Semantic chunks (docs, knowledge repos, prior PRs, external MCP context) | Up to 20% | Fills remaining budget |

**Mandatory Pre-Flight Redaction:** Every context package — whether sent to a cloud API, local Ollama, or copied into **Normal Chat (`ChatBridgeProvider`)** — runs through `redactSecrets()` first.

---

## 5. AI Slop & Bloat Detector (`packages/context/src/slop.ts`)

Computes `slopScore` (`0–100`) deterministically to flag low-quality, bloated, or copy-pasted AI-generated PRs:
- Repeated 6+ line normalized code blocks added in the same PR.
- Unused newly added imports or dead local helpers.
- High boilerplate comment-to-code ratio restating trivial syntax.
- Large diff (`>600` added lines) with zero test modifications and scattered unrelated files.
- Broken relative local imports that fail path resolution.
