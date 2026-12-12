/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({ ...require('../shared.js')(config, 'shield-action'), name: 'ShieldAction', frameworks: ['ManagedSettings', 'FamilyControls', 'DeviceActivity'] });
