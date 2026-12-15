import type { ExpoConfig } from 'expo/config';

export const BUNDLE_ID = 'app.offswitch.ios';
export const APP_GROUP = `group.${BUNDLE_ID}`;
const BACKGROUND = '#000000';

const config: ExpoConfig = {
  name: 'OffSwitch',
  slug: 'offswitch',
  scheme: 'offswitch',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: BACKGROUND,
  platforms: ['ios', 'web'],
  ios: {
    bundleIdentifier: BUNDLE_ID,
    buildNumber: '1',
    supportsTablet: false,
    entitlements: {
      'com.apple.developer.family-controls': true,
      'com.apple.security.application-groups': [APP_GROUP],
      'com.apple.developer.healthkit': true,
      'com.apple.developer.healthkit.access': [],
    },
    infoPlist: {
      NSHealthShareUsageDescription:
        'OffSwitch reads your recorded sleep from Apple Health to show it next to your Night Lock history. It never writes to Health.',
      ITSAppUsesNonExemptEncryption: false,
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1', '1C8F.1'],
        },
      ],
    },
  },
  web: { output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    'expo-router',
    ['expo-build-properties', { ios: { deploymentTarget: '16.4' } }],
    ['expo-audio', { microphonePermission: false, enableBackgroundPlayback: true }],
    'expo-font',
    '@react-native-community/datetimepicker',
    ['expo-splash-screen', { backgroundColor: BACKGROUND, image: './assets/splash-icon.png', imageWidth: 160 }],
    ['expo-notifications', { color: '#F6A852', enableRemoteNotifications: false }],
    '@bacons/apple-targets',
  ],
  experiments: { typedRoutes: true },
};

export default config;
