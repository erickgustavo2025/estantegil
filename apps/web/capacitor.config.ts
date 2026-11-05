import type { CapacitorConfig } from '@capacitor/cli';

// O app usa a mesma interface web. Com o esquema http, a origem é http://localhost, que o
// WebView trata como contexto seguro (a câmera funciona) e que consegue falar com uma API de
// teste sem HTTPS na rede local. O tráfego sem criptografia só é liberado nos builds de debug.
const config: CapacitorConfig = {
  appId: 'com.estantegil.app',
  appName: 'EstanteGil',
  webDir: 'dist',
  server: { androidScheme: 'http' },
  android: { allowMixedContent: false },
};

export default config;
