import DeviceActivity
import Foundation

/// Runs Night Lock while OffSwitch is closed: shields at bedtime, releases at wake, ends breaks on time.
final class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    guard NightShared.isNight(activity) else { return }
    NightShared.beginNight(manual: false, until: NightShared.endDate(of: activity))
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    if NightShared.isNight(activity) || activity == NightShared.manualActivity {
      NightShared.intervalEnded()
    } else if activity == NightShared.breakActivity {
      NightShared.endBreak()
    }
  }

  override func intervalWillEndWarning(for activity: DeviceActivityName) {
    super.intervalWillEndWarning(for: activity)
    if activity == NightShared.breakActivity { NightShared.endBreak() }
  }
}
