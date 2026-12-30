# 06 — Static Analyzers, 50+ Linters, Supply-Chain Security & `ast-grep` (`packages/tools`)

Every static, SAST, secret, supply-chain, IaC, container, and OpenAPI check in **MergeGuard** is free, open-source, and language-aware—providing reproducible findings before any AI tokens are spent.

---

## 1. Architecture of `packages/tools`

1. **Tool Registry (`src/registry.ts`):** Declarative catalog of 50+ tools indexed by file extension, config files, CLI invocation, and output parser (SARIF v2.1.0 / JSON / regex).
2. **Smart Language Activation:** Runs **only** tools matching files modified in the PR (or repo scan target), skipping missing optional binaries cleanly without breaking reviews.
3. **Zero-Install Built-In Analyzers (Always Active):**
   - **Secret & PII Detector:** Regex + Shannon-entropy detection for AWS keys, GitHub PATs, Stripe keys, Slack webhooks, PEM private keys, DB URLs with passwords, and unmasked PII sinks.
   - **Dangerous Code Sink Detector:** `eval()`, `new Function()`, shell injection (`exec` + interpolation), `dangerouslySetInnerHTML`, `rejectUnauthorized: false`, raw SQL string concatenation.
   - **Supply-Chain & Lockfile Guard:** Inspects modified `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `requirements.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml` for suspicious `postinstall`/`preinstall` scripts, git/tarball URLs, and queries OSV (`https://api.osv.dev/v1/querybatch`, `4s` timeout, graceful skip when offline/air-gapped, or local `osv-scanner` when installed) for known CVEs & malicious packages!
4. **Universal SARIF Normalizer (`src/sarif.ts`):**
   - Normalizes all tool outputs to `StaticFinding` (`tool`, `ruleId`, `path`, `line`, `endLine`, `severity`, `category`, `title`, `message`, `fixPatch`, `cweId`, `packageName`).

---

## 2. Full 50+ Tool Catalog (`packages/tools/src/catalog/*`)

| Domain | Supported Open-Source Tools |
|---|---|
| **AST Engine** | `ast-grep` (`sg`) with built-in security/bug packs + custom `rule_dirs` & `util_dirs` |
| **JS / TS / Web** | `eslint`, `oxlint`, `biome`, `tsc`, `stylelint`, `htmlhint` |
| **Python** | `ruff`, `flake8`, `pylint`, `mypy`, `bandit` |
| **Go / Rust / C++** | `golangci-lint`, `revive`, `clippy`, `cppcheck`, `clang-tidy` |
| **JVM / Mobile / .NET** | `pmd`, `checkstyle`, `detekt`, `ktlint`, `swiftlint`, `roslynator` |
| **Ruby / PHP / Elixir** | `rubocop`, `phpstan`, `credo` |
| **Multi-Lang SAST** | `semgrep`, `opengrep`, `bearer` |
| **Secrets & PII** | Built-in `mergeguard-secrets`, `gitleaks`, `trufflehog`, `presidio-analyzer` |
| **Supply Chain & Vulns** | Built-in `mergeguard-osv`, `osv-scanner`, `npm-audit-offline`, `license-checker` |
| **IaC / Containers / CI** | `checkov`, `tfsec`, `trivy`, `hadolint`, `kubelinter`, `yamllint`, `actionlint`, `dotenv-linter` |
| **API / Schema / Docs** | `oasdiff` (OpenAPI breaking changes), `spectral`, `buf` (Protobuf), `sqlfluff`, `shellcheck`, `shfmt`, `markdownlint`, `vale` |

---

## 3. `ast-grep` Integration (`src/astGrep.ts`)

- Reads `tools.ast_grep.essential_rules`, `rule_dirs`, and `util_dirs` from `.mergeguard.yaml`.
- Runs `sg scan --json` scoped strictly to changed PR files.
- Converts `ast-grep` `replacement` fields straight into one-click ```` ```suggestion ```` patches.

---

## 4. Zero-Trust Sandbox Execution

- Always invokes binaries via `execFile` (`shell: false`) with strict per-tool timeouts (`15s`), `2 MB` stdout limit, and path-traversal checks (`path.resolve(repoRoot, file)`).
- Never executes untrusted repo scripts (`npm install`, `.eslintrc.js` arbitrary JS code in untrusted forks unless running inside the isolated Docker `sandbox` container with `--network=none` and read-only mount).
- Filters PR-level lint findings strictly to lines touched in the diff (`±3` lines) so unrelated legacy lint debt never floods developers.
