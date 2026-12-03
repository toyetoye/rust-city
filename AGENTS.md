# Rust City — Shared Agent Rules (Claude Code + Codex)

Both Claude Code and OpenAI Codex work on this repository via separate git worktrees.

## Core Architecture & Art Rules
- Aesthetic: Machinarium-inspired hand-inked dieselpunk diorama. Zero flat primitives, zero neon colors, zero emoji placeholders, zero written dialogue in gameplay.
- Stack: TypeScript + Vite + Phaser 4.2.1 (WebGL) + Vitest + Playwright visual verification.
- Use Phaser 4.2.1 unified Filters and Render Nodes; never use removed Phaser 3 WebGL pipelines, `BitmapMask`, or `setTintFill()`.
- Always read `docs/HANDOFF.md` at session start and update it before finishing a task.

## Strict Ownership Boundaries (When Running in Parallel)
- Claude Code owns: `src/engine/**`, `src/rooms/**`, `src/audio/**`, `assets/backgrounds/**` (dev port: 5173)
- Codex owns: `src/state/**`, `assets/sprites/**`, `tests/**` (dev port: 5174)
- Human PM owns: `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `playwright.config.ts`, `src/types/**`, and merges to `main`.
- `docs/**` is shared: either agent may edit `docs/HANDOFF.md` and the feature notes for its own lane. Changes to `docs/GDD.md` need PM sign-off.
- If a task requires editing a file outside your lane, STOP and report the required change instead of editing it.

## Verification Gate
- Every gameplay/visual change requires running unit tests AND capturing a headless Playwright screenshot to verify layout, scale, and contrast before declaring done.

## Windows sprite forge
- Always invoke Python for `agent-sprite-forge` via `C:\Python313\python.exe` with `$env:PYTHONUTF8 = '1'` set in PowerShell.
- M1 uses the Codex CLI for Tock's master still and the sprite style spike in `assets/sprites/**`. Choose the M3 animation path after reviewing the M1 still. The options are a `vex` modular rig and an image-to-video route with a configured key.
