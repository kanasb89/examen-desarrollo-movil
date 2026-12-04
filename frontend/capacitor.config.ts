import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gastosnap.app',
  appName: 'GastoSnap',
  webDir: 'www',
  server: {
    // Permite llamar a la API por HTTP (sin TLS) en desarrollo local.
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
