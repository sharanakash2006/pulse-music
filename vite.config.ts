import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createLocalMusicPlugin } from './server/localMusicPlugin';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), createLocalMusicPlugin(__dirname)],
  server: {
    host: true,
    allowedHosts: [
      'pulsemusic.com',
      'www.pulsemusic.com',
      'localhost',
      '127.0.0.1',
      '.onrender.com',
    ],
  },
  preview: {
    host: true,
    allowedHosts: [
      'pulsemusic.com',
      'www.pulsemusic.com',
      'localhost',
      '127.0.0.1',
      '.onrender.com',
    ],
  },
});
