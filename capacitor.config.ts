import type { CapacitorConfig } from '@capacitor/cli';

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
//       serverClientId: '731941916866-ddbasncoom4l5s6bl88rl48pe2l7f1cd.apps.googleusercontent.com',
//       androidClientId: '731941916866-v6bqsb3eekasrn170k700nis50c2tbto.apps.googleusercontent.com',
//       forceCodeForRefreshToken: true,
//     },
//   },
// };
// export default config;

const config: CapacitorConfig = {
  appId: 'com.skin.care.store',
  appName: 'shopKh',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    CapacitorCookies: {
      enabled: true,
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      // Only provide the Web Client ID here
      serverClientId: '731941916866-ddbasncoom4l5s6bl88rl48pe2l7f1cd.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    },
  },
};
export default config;