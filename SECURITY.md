# Security Policy & Threat Model Overview

MergeGuard inspects source code, connects to Git hosting platforms, executes static analyzers on untrusted pull request diffs, and calls LLM providers. Security is foundational to the architecture.

For the full engineering threat model and sandbox specifications, see [docs/12-SECURITY-TESTING-AND-OPS.md](./docs/12-SECURITY-TESTING-AND-OPS.md).

---

## 1. Core Security Guarantees

1. **Zero-Trust Pull Request Handling:**
   - Never run `npm install`, repository build scripts, arbitrary `postinstall` hooks, or user code from an untrusted fork PR inside the MergeGuard host process.
   - Static analyzers (`ast-grep`, linters, SAST) run only on checked-out file snapshots with strict timeouts, memory/CPU caps, disabled network egress (except explicit vulnerability DB tools), and non-privileged execution (sandbox/container isolation in production).
2. **Prompt Injection Defense:**
   - Treat PR titles, descriptions, commit messages, source comments, and diff contents as **untrusted data**, never instructions.
   - Isolate system instructions from `<untrusted_pr_diff>` XML/delimiter envelopes, validate all LLM outputs against strict JSON schemas, and restrict tool/action invocations on untrusted PRs.
3. **Cryptographic Webhook & App Auth:**
   - Verify every GitHub webhook using `X-Hub-Signature-256` against the raw UTF-8 request body via `crypto.timingSafeEqual` (constant-time comparison).
   - Sign GitHub App JWTs using `RS256` (`node:crypto`) with <= 10 minute expiry and cache short-lived installation tokens in memory only.
4. **Secret Hygiene & Redaction:**
   - Pre-scan outbound LLM context for high-confidence secrets (`AKIA...`, `ghp_`, `github_pat_`, PEM private keys, JWTs) and redact `[REDACTED_SECRET]` before sending code to external LLM providers.
   - Never log, return in HTTP APIs, or render raw tokens/private keys in the Web UI.
   - Ignore `.env*` (except `.env.example`), `*.pem`, `data/`, and `*.sqlite*` via `.gitignore`.

---

## 2. Reporting a Vulnerability

If you discover a security vulnerability in MergeGuard:
- **Do NOT** open a public GitHub issue with exploit details.
- Report privately via GitHub Security Advisories on `https://github.com/Gagan-k0/MergeGuard/security/advisories/new` (or contact the repository maintainer `Gagan-k0`).
- Include reproduction steps, affected component (`web`, `github`, `tools`, `cli`, `mcp`), and potential impact.
