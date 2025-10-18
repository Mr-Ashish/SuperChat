import { defineConfig } from 'vite';
import { resolve } from 'path';

// Alternative simpler config without vite-plugin-web-extension
// If the main config doesn't work, rename this to vite.config.ts

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: process.env.NODE_ENV === 'development',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/popup.html'),
        'background/service-worker': resolve(__dirname, 'src/background/service-worker.ts'),
        'content/chatgpt/content': resolve(__dirname, 'src/content/chatgpt/content.ts'),
        'content/gemini/content': resolve(__dirname, 'src/content/gemini/content.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // Keep the directory structure
          if (chunkInfo.name.includes('/')) {
            return '[name].js';
          }
          return 'popup/[name].js';
        },
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name?.endsWith('.css')) {
            return 'content/shared/[name][extname]';
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@background': resolve(__dirname, './src/background'),
      '@content': resolve(__dirname, './src/content'),
      '@popup': resolve(__dirname, './src/popup'),
      '@storage': resolve(__dirname, './src/storage'),
      '@utils': resolve(__dirname, './src/utils'),
      '@types': resolve(__dirname, './src/types'),
    },
  },
});
