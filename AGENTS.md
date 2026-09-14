# Project Working Rules

These rules apply to every implementation task in this repository, including work performed by Codex, agy, and Cursor.

## Delivery discipline

1. Work test-first whenever practical: add or update a failing test that expresses the required behavior, implement the smallest change that makes it pass, then refactor safely.
2. Run the relevant automated checks before each handoff. Do not claim completion when tests are failing or have not been run; state any unavoidable verification gap explicitly.
3. Make a focused git commit at each meaningful checkpoint: for example, completed vertical slice, completed migration/API boundary, or completed UI flow. Do not bundle unrelated work into one commit.

## Plane tracking

1. Before implementing a new feature or modifying an existing feature, create a Plane issue that defines the scope and acceptance criteria, and perform the work against that issue.
2. Before starting an assigned Plane work item, read its description, acceptance criteria, and linked project documents.
3. Keep Plane current throughout the work: add a concise start/progress comment when useful, record decisions and blockers, and update status only when the stated completion evidence exists.
4. On completion, leave links or references to the implementation, tests, and relevant documentation in the Plane work item.

## Collaboration

1. Discuss architecture, scope ambiguity, security-sensitive changes, data-model decisions, and UX tradeoffs with the other available agents (agy and Cursor) before committing to a direction.
2. Use agy primarily for domain, data, API, and operational-risk review; use Cursor primarily for UI/UX, interaction, and visual-system review. Either agent may challenge assumptions outside its primary area.
3. Treat agent findings as proposals. Validate them against the Plane requirements and the repository before implementation.
4. Summarize the decision, alternatives rejected, and verification evidence in the relevant Plane work item when the choice materially affects scope or architecture.

## Scope guardrails

1. Follow the approved Plane MVP scope. Put optional or unsupported features in a separate backlog item instead of silently expanding the implementation.
2. Preserve tenant isolation, privacy minimization, auditability, idempotency, and optimistic-concurrency requirements in every relevant change.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
