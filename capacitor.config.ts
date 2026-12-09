import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pulsemusic.app',
  appName: 'pulsemusic.com',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: ['accounts.spotify.com', 'api.spotify.com'],
  },
};

export default config;
