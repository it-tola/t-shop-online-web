// import type { CapacitorConfig } from '@capacitor/cli';
// import { config as loadEnv } from 'dotenv';

// loadEnv();

// const config: CapacitorConfig = {
//   appId: 'com.skin.care.store',
//   appName: 'skin-care-store',
//   webDir: 'dist',
//   server: {
//     androidScheme: 'http',
//     cleartext: true,
//   },
//   plugins: {
//     GoogleAuth: {
//       scopes: ['profile', 'email'],
//       serverClientId: process.env.VITE_GOOGLE_CLIENT_ID_WEB,
//       forceCodeForRefreshToken: true,
//     },
//   },
// };

// export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.skin.care.store',
  appName: 'skin-care-store',
  webDir: 'dist',
  server: {
    androidScheme: 'http', // Changed to https (better for Google Auth)
    cleartext: true,
  },
  plugins: {
    GoogleAuth: {
      scopes: ['profile', 'email'],
      // Only provide the Web Client ID here
      serverClientId: '731941916866-ddbasncoom4l5s6bl88rl48pe2l7f1cd.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
};
export default config;