import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    plugins: [react()],
    base: single ? './' : '/',
    server: { host: true, port: 5173, open: false },
    build: single
      ? {
          outDir: 'dist-single',
          sourcemap: false,
          cssCodeSplit: false,
          // 降到 es2017 并用 IIFE，避免微信等内置浏览器不支持 ES module 导致白屏
          target: 'es2017',
          assetsInlineLimit: 100_000_000,
          rollupOptions: {
            output: { format: 'iife', inlineDynamicImports: true },
          },
        }
      : { outDir: 'dist', sourcemap: false },
  };
});