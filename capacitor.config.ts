import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lore.todo',
  appName: 'To-Do',
  webDir: 'dist',
  // sfondo della WebView prima che la pagina sia disegnata
  android: { backgroundColor: '#191716' },
  plugins: {
    App: {
      // "Indietro" resta quello di sistema; lo si intercetta solo nella pagina Supplementi
      disableBackButtonHandler: true
    }
  }
};

export default config;
