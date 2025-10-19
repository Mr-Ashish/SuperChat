import { defineConfig } from 'vite';
import webExtension from 'vite-plugin-web-extension';
import { resolve } from 'path';

export default defineConfig({
  plugins: [
    webExtension({
      manifest: resolve(__dirname, 'src/manifest.json'),
      scriptViteConfig: {
        build: {
          outDir: resolve(__dirname, 'dist'),
        },
      },
    }),
  ],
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
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    sourcemap: true, // Always generate sourcemaps for debugging
    minify: false, // Disable minification for easier debugging
    rollupOptions: {
      output: {
        // Preserve module structure and readable code
        manualChunks: undefined,
      },
    },
  },
});
