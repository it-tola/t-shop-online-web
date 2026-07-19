import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.skin.care.store',
  appName: 'skin-care-store',
  webDir: 'dist',
  plugins: {
    GoogleAuth: {
      scopes: [ "profile", "email" ],
      serverClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;
