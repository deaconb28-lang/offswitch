import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import config, { APP_GROUP } from '../app.config';
import { PRODUCT_IDS } from '../src/domain/entitlement';
import { BREAK_MINUTES, MAX_BREAKS } from '../src/domain/nightLock';

const root = join(__dirname, '..');
const swift = (p: string) => readFileSync(join(root, p), 'utf8');
const shared = swift('modules/off-switch-native/ios/NightShared.swift');

/** Values that must agree across TypeScript, Swift and the generated native project. */
describe('native contracts', () => {
  it('uses one App Group everywhere', () => {
    expect(shared).toContain(`static let appGroup = "${APP_GROUP}"`);
    expect(config.ios?.entitlements?.['com.apple.security.application-groups']).toEqual([APP_GROUP]);
  });

  it('keeps break rules identical in the app and the shield extensions', () => {
    expect(shared).toContain(`static let breakMinutes = ${BREAK_MINUTES}`);
    expect(shared).toContain(`static let maxBreaks = ${MAX_BREAKS}`);
  });

  it('checks entitlement against the same product identifiers', () => {
    const purchases = swift('modules/off-switch-native/ios/Purchases.swift');
    for (const id of PRODUCT_IDS) expect(purchases).toContain(`"${id}"`);
    const storekit = swift('OffSwitch.storekit');
    for (const id of PRODUCT_IDS) expect(storekit).toContain(`"${id}"`);
  });

  it('names extension classes the way the target plugin expects', () => {
    expect(swift('targets/ActivityMonitor/DeviceActivityMonitorExtension.swift')).toContain('class DeviceActivityMonitorExtension: DeviceActivityMonitor');
    expect(swift('targets/ShieldConfiguration/ShieldConfigurationExtension.swift')).toContain('class ShieldConfigurationExtension: ShieldConfigurationDataSource');
    expect(swift('targets/ShieldAction/ShieldActionExtension.swift')).toContain('class ShieldActionExtension: ShieldActionDelegate');
  });

  it('shares one NightShared source with every extension', () => {
    for (const t of ['ActivityMonitor', 'ShieldConfiguration', 'ShieldAction']) {
      expect(swift(`targets/${t}/NightShared.swift`)).toBe(shared);
    }
  });

  it('exposes every bridge method the TypeScript contract declares', () => {
    const contract = readFileSync(join(root, 'modules/off-switch-native/index.ts'), 'utf8');
    const module = swift('modules/off-switch-native/ios/OffSwitchNativeModule.swift');
    const declared = [...contract.matchAll(/^\s{2}(\w+)\(/gm)].map((m) => m[1]);
    expect(declared.length).toBeGreaterThan(15);
    for (const name of declared) expect(module).toMatch(new RegExp(`Function\\("${name}"\\)`));
  });
});
