import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('react-dom'))                          return 'vendor-react';
          if (id.includes('react-router') || id.includes('react/'))  return 'vendor-react';
          if (id.includes('@tanstack/react-query'))              return 'vendor-query';
          if (id.includes('i18next') || id.includes('react-i18next')) return 'vendor-i18n';
          if (id.includes('lucide-react'))                       return 'vendor-icons';
          if (id.includes('axios') || id.includes('zustand'))   return 'vendor-state';
          return 'vendor';
        },
      },
    },
  },
});
