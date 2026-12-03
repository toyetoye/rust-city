import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    // Claude's lane runs on 5173 and Codex's on 5174 (`npm run dev -- --port 5174`).
    // Fail instead of drifting onto the other lane's port.
    port: 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    // Phaser alone is larger than Vite's default 500 kB warning threshold.
    chunkSizeWarningLimit: 2500,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
