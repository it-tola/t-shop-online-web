import type { CapacitorConfig } from '@capacitor/cli';
import { config as loadEnv } from 'dotenv';

loadEnv();

const config: CapacitorConfig = {
  appId: 'com.skin.care.store',
  appName: 'skin-care-store',
  webDir: 'dist',
  server: {
    androidScheme: 'http',
    cleartext: true,
  },
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: process.env.VITE_GOOGLE_CLIENT_ID_WEB,
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;