import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Dev server on 5173 (the mock API allows only this origin). Tests run in jsdom.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
