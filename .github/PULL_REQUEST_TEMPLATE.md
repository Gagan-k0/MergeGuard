## Summary
<!-- Describe what this PR changes and why -->

## Related Issue / Milestone
- Refs: #
- Phase: <!-- e.g. Phase 1 / Phase 4 -->

## Architecture & Spec Alignment
- [ ] Matches specifications in `docs/` (or includes doc/ADR updates in this PR)
- [ ] Shared domain logic placed in `packages/*` (not duplicated across `apps/*`)
- [ ] Erasable TypeScript syntax preserved (no `enum`, no parameter properties, uses `import type`)

## Security & Privacy Checklist
- [ ] No hardcoded tokens, private keys, `.env.local`, or `.sqlite` files
- [ ] Untrusted PR inputs handled safely (no shell interpolation, secret redaction preserved)

## Verification
- [ ] `npm test` passed
- [ ] `npm run typecheck` passed
- [ ] `npm --workspace=apps/web run lint` passed (if web changed)
- [ ] `npm run build` passed
