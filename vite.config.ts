import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // The hosted build lives under /plc-learner/ on GitHub Pages; locally it is served from the root.
  base: process.env.BASE_PATH || '/',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.WEB_PORT) || 5173,
    proxy: { '/api': `http://127.0.0.1:${process.env.PORT || 3001}` },
  },
  test: { testTimeout: 30000 },
} as any);
