import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.baseonboard.app',
  appName: 'Base on Board',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#0f2942',
  },
};

export default config;
