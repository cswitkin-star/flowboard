/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// "/" is the static landing page (index.html). Every app route (/login, /boards, /reset-password…)
// is served by the SPA shell (app.html), mirroring the rewrites in vercel.json.
const APP_ROUTE = /^\/(login|boards|reset-password)(\/|\?|$)/
const spaFallback = (): Plugin => {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    if (req.url && APP_ROUTE.test(req.url)) req.url = '/app.html'
    next()
  }
  return {
    name: 'app-shell-fallback',
    configureServer: (s) => void s.middlewares.use(rewrite),
    configurePreviewServer: (s) => void s.middlewares.use(rewrite),
  }
}

export default defineConfig({
  plugins: [react(), spaFallback()],
  test: {
    environment: 'jsdom',
    globals: true,
    css: true,
    restoreMocks: true,
    setupFiles: ['./src/test/setup.ts'],
    // Dummy values so the real Supabase client can never point at a real project.
    env: {
      VITE_SUPABASE_URL: 'http://localhost:54321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-key',
    },
  },
  build: {
    rollupOptions: {
      input: { landing: 'index.html', app: 'app.html' },
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-supabase': ['@supabase/supabase-js'],
        },
      },
    },
  },
})
