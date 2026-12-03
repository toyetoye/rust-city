# Rust City — Shared Agent Rules (Claude Code + Codex)

Both Claude Code and OpenAI Codex work on this repository via separate git worktrees.

## Core Architecture & Art Rules
- Aesthetic: Machinarium-inspired hand-inked dieselpunk diorama. Zero flat primitives, zero neon colors, zero emoji placeholders, zero written dialogue in gameplay.
- Stack: TypeScript + Vite + Phaser (WebGL) + Vitest + Playwright visual verification.
- Always read `docs/HANDOFF.md` at session start and update it before finishing a task.

## Strict Ownership Boundaries (When Running in Parallel)
- Claude Code owns: `src/engine/**`, `src/rooms/**`, `src/audio/**` (dev port: 5173)
- Codex owns: `src/state/**`, `assets/sprites/**`, `tests/**` (dev port: 5174)
- Human PM owns: `package.json`, `package-lock.json`, `src/types/**`, and merges to `main`.
- If a task requires editing a file outside your lane, STOP and report the required change instead of editing it.

## Verification Gate
- Every gameplay/visual change requires running unit tests AND capturing a headless Playwright screenshot to verify layout, scale, and contrast before declaring done.
