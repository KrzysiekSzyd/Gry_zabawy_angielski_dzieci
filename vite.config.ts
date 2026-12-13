import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const base = process.env.GITHUB_ACTIONS ? '/Gry_zabawy_angielski_dzieci/' : '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      includeAssets: [
        'icon.svg',
        'avatars/lili_head.png',
        'avatars/laura_head.png',
        'images/gitgit_web_scene.jpg',
      ],
      manifest: {
        name: 'Drużyna Słów — Przygoda po Angielsku',
        short_name: 'Drużyna Słów',
        description: 'Turowa gra przygodowa do nauki angielskiego dla dzieci',
        theme_color: '#10b981',
        background_color: '#ecfdf5',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
