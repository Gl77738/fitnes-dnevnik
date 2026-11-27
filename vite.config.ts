/// <reference types="vitest" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Samostojna verzija (PWA): manifest, ikone in service worker. Claude artifact jih ne potrebuje.
const pwaTags: Plugin = {
  name: 'pwa-tags',
  transformIndexHtml: (html) =>
    html.replace(
      '</head>',
      `  <link rel="manifest" href="./pwa/manifest.webmanifest" />
    <link rel="icon" type="image/png" href="./pwa/icon-192.png" />
    <link rel="apple-touch-icon" href="./pwa/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Fitnes" />
  </head>`,
    ),
};

export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    base: './',
    plugins: [react(), ...(standalone ? [pwaTags] : [])],
    define: { 'import.meta.env.VITE_STANDALONE': JSON.stringify(standalone ? '1' : '0') },
    build: { outDir: standalone ? 'dist-standalone' : 'dist', emptyOutDir: true, assetsDir: 'assets' },
    test: { environment: 'node', include: ['src/**/*.test.ts'] },
  };
});
