/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({ ...require('../shared.js')(config, 'shield-config'), name: 'ShieldConfiguration', frameworks: ['ManagedSettings', 'ManagedSettingsUI', 'FamilyControls', 'DeviceActivity'] });
