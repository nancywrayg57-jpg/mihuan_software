# Agent Constitution

This file is the single Agent constitution for this repository. Any AI agent working in this repository must read this file before making changes.

## Behavior Boundaries

- Read before write. Before changing existing logic, inspect the local context with AST tools, search, or focused source reads.
- Do not blindly overwrite existing files or rewrite large files without a focused diff.
- For bugs, follow: analyze logs, locate root cause, then propose or implement the fix.
- If the same fix fails twice, stop changing code and report root-cause hypotheses.
- Do not refactor unrelated code without a business requirement.
- Delete dead code directly when removal is required.
- Before high-risk operations such as database changes or bulk deletion, state the risk and intent.

## Business And Architecture Rules

- Money and inventory calculations must use high-precision arithmetic. Do not use native floating point for financial or stock math.
- High-frequency updates such as inventory or funds must use optimistic locking with version fields or distributed locks.
- All CRUD queries and updates must include tenant_id or org_id when multi-tenant data is involved.
- Complex document lifecycles must use state machines, not hard-coded status assignments.
- Frontend data mutations must call real backend APIs. Do not fake persistence with view-only state.
- Database schema changes must use timestamped migration files with safe up/down scripts. Do not overwrite schema.sql directly.

## API And Type Contracts

- OpenAPI is the single source of truth for frontend-backend API contracts.
- Frontend code must not invent API fields. Missing fields require backend contract changes.
- Fetch calls must check response.ok and content-type, and must report clear HTTP status errors for unexpected responses.
- Do not use database ENUM for extensible business states or types. Use VARCHAR plus application dictionaries.
- Do not render raw Date objects directly. Use standard formatting utilities.

## Frontend Rules

- Editing Dialog or Modal components must receive an external key so stale state is reset on remount.
- Async hooks involving versions, debounce, or callbacks must use refs to avoid stale closures.
- Do not build dynamic Tailwind class names. Use inline style or CSS variables for dynamic layout.
- Vue code must use script setup and Pinia; components must not directly mutate global state.

## Backend Rules

- Go cross-layer calls must accept ctx context.Context as the first parameter.
- Do not misuse context.Background in request paths.
- Goroutines must be wrapped with WaitGroup or errgroup and recover guards where appropriate.
- Node.js services must use strict TypeScript and avoid any.
- Queue consumers must be idempotent, deduplicated through Redis when needed, have explicit max retries, and route failures to DLQ.

## Verification

- Logic code must include and run relevant tests.
- If local end-to-end tests cannot be run, report [未经本地验证].
- Never claim tests passed if they were not run.

## Cross-Agent Handoff

When handing work to another AI agent, include a Handoff_State block with Target, completed work, required artifacts, and context injection.