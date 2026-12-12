import { Platform } from 'react-native';

// Skia's web renderer needs CanvasKit before any Skia module is evaluated.
if (Platform.OS === 'web') {
  const { LoadSkiaWeb } = require('@shopify/react-native-skia/lib/module/web');
  LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => require('expo-router/entry'));
} else {
  require('expo-router/entry');
}
