import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import * as dotenv from 'dotenv';
import path from 'path';
import { defineConfig, normalizePath } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import dynamicImport from 'vite-plugin-dynamic-import';

dotenv.config();

// https://vitejs.dev/config
export default defineConfig({
  root: 'view',
  server: {
    port: parseInt(process.env.CLIENT_PORT || '3200'),
    // Fail loudly instead of silently drifting to the next free port
    strictPort: true,
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        `${normalizePath(path.resolve('content'))}/**`,
      ],
    },
    proxy: {
      '/ws': {
        target: `ws://localhost:${process.env.SERVER_PORT ?? '3300'}`,
        ws: true,
      },
      '/api': {
        target: `http://localhost:${process.env.SERVER_PORT ?? '3300'}/api`,
        rewrite: (path: string) => path.replace(/^\/api/, ''),
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: '../dist/view',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'view'),
    },
  },
  plugins: [
    dynamicImport({
      filter(id) {
        if (id.includes('./node_modules/tone')) {
          return true;
        }
      },
    }),
    react(),
    tailwindcss(),
    VitePWA({
      injectRegister: false,
      registerType: 'prompt',
      workbox: {
        globPatterns: [
          'index.html',
          'assets/*.{js,css,wasm}',
          'fonts/*.{ttf,woff2}',
          'favicon.*',
          'icons/apple-touch-icon.png',
        ],
        navigateFallbackDenylist: [
          /^\/(?:api|ws)(?:[/?]|$)/,
          /\/[^/?]+\.[^/?]+(?:\?|$)/,
        ],
        cleanupOutdatedCaches: true,
      },
      manifest: {
        id: '/',
        start_url: '/',
        scope: '/',
        name: 'Forrest Wilkins',
        short_name: 'Forrest',
        description:
          'Interactive art and sound experiments by Forrest Wilkins.',
        display: 'standalone',
        background_color: '#0a0a0a',
        theme_color: '#0a0a0a',
        icons: [
          {
            src: '/icons/planet-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/planet-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/planet-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          { name: 'Color Grid', url: '/color-grid' },
          { name: 'Ripples', url: '/ripples' },
        ],
      },
    }),
  ],
});
