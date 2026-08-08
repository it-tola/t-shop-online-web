// import type { CapacitorConfig } from '@capacitor/cli';
// import { config as loadEnv } from 'dotenv';

// loadEnv();

// const config: CapacitorConfig = {
//   appId: 'com.skin.care.store',
//   appName: 'skin-care-store',
//   webDir: 'dist',
//   plugins: {
//     GoogleAuth: {
//       scopes: [ 'profile', 'email' ],
//       // This MUST be the Web OAuth 2.0 Client ID (from Google Cloud Console)
//       // NOT the Android client ID.
//       // The Android client ID is registered in google-services.json automatically.
//       serverClientId: process.env.VITE_GOOGLE_CLIENT_ID,
//       forceCodeForRefreshToken: true,
//     },
//   },
// };

// export default config;

import type { CapacitorConfig } from '@capacitor/cli';
import { config as loadEnv } from 'dotenv';

loadEnv();

const config: CapacitorConfig = {
  appId: 'com.skin.care.store',
  appName: 'skin-care-store',
  webDir: 'dist',
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      // Web Client ID here so Android receives idToken for your backend
      serverClientId: process.env.VITE_GOOGLE_CLIENT_ID_WEB,
      forceCodeForRefreshToken: true,
    },
  },
};

export default config;