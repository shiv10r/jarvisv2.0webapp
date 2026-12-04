import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Dev server on 5173 (the API allows only this origin by default). Tests run in jsdom.
// Two test styles live in this repo and must not share a runner:
//   vitest      : React components and the browser-facing code (listed below);
//   node --test : the small pure helpers (see "test:node" in package.json), which import node:test.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    include: [
      'src/features/**/*.test.{ts,tsx}',
      'src/design/**/*.test.{ts,tsx}',
      'src/lib/auth/**/*.test.ts',
      'src/lib/run/**/*.test.ts',
      'src/lib/pwa/**/*.test.ts',
      'src/lib/api/client.test.ts',
      'src/lib/voice/browserSpeech.test.ts',
    ],
    // These two sit in folders vitest covers but import node:test, so only test:node runs them.
    exclude: ['src/features/shell/modeStore.test.ts', 'src/lib/pwa/register.test.ts', '**/node_modules/**'],
  },
})
