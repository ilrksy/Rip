import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
import catalog from './src/story/collectibles.json';
import react from '@vitejs/plugin-react';

export default defineConfig({
  define: {
    __LOCAL_DECOR__: JSON.stringify(
      Object.keys(catalog.files).every(
        (id) => catalog.samples.includes(id) || existsSync('public/assets/decor/live/' + id + '.png')
      )
    ),
  },
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
});
