/** Entitlements every Screen Time extension needs. Mirrors the app's App Group from app.config.ts. */
module.exports = (config, type) => ({
  type,
  deploymentTarget: '16.4',
  entitlements: {
    'com.apple.developer.family-controls': true,
    'com.apple.security.application-groups': config.ios.entitlements['com.apple.security.application-groups'],
  },
});
