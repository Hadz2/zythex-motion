import { defineConfig } from 'vite';

// The preview dashboard (Remotion Player) is a plain Vite SPA.
// `public/` (fonts, sounds, logos, renders) is served from the site root,
// which is exactly where Remotion's staticFile() resolves inside the Player.
export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  server: { host: true },
  build: { outDir: 'dist', chunkSizeWarningLimit: 1500 },
});
