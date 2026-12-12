/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({ ...require('../shared.js')(config, 'device-activity-monitor'), name: 'ActivityMonitor', frameworks: ['DeviceActivity', 'FamilyControls', 'ManagedSettings'] });
