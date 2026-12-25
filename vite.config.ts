import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('recharts') || id.includes('/d3-') || id.includes('victory-vendor')) {
            return 'vendor-charts';
          }
          if (id.includes('/firebase/') || id.includes('/@firebase/')) {
            return 'vendor-firebase';
          }
          if (id.includes('/@supabase/')) {
            return 'vendor-supabase';
          }
          if (id.includes('/@phosphor-icons/')) {
            return 'vendor-icons';
          }
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router') ||
            id.includes('/i18next') ||
            id.includes('/react-i18next')
          ) {
            return 'vendor-react';
          }
          if (id.includes('/@tanstack/')) {
            return 'vendor-query';
          }
          if (id.includes('/react-hook-form/') || id.includes('/@hookform/') || id.includes('/zod/')) {
            return 'vendor-forms';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    css: false,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
