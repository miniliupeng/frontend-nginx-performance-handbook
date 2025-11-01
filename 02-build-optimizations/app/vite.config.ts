import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'stats.html',
      open: false,
      gzipSize: true,
      brotliSize: true,
    }),
    ViteImageOptimizer({
      jpg: {
        quality: 60,
      },
      jpeg: {
        quality: 80,
      },
      png: {
        quality: 80,
      },
    }),
  ],
});
