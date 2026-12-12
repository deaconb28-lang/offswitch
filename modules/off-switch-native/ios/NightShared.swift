import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

/// Night Lock state shared by the app and its Screen Time extensions through the App Group.
/// This file is compiled into the app module and, via symlinks, into every extension target.
/// Every transition is idempotent because system callbacks can repeat or arrive out of order.
enum NightShared {
  static let appGroup = "group.app.offswitch.ios"
  static let breakMinutes = 5
  static let maxBreaks = 2
  static let manualActivity = DeviceActivityName("offswitch.manual")
  static let breakActivity = DeviceActivityName("offswitch.break")
  private static let nightPrefix = "offswitch.night."
  private static let storeName = ManagedSettingsStore.Name("offswitch.night")
  private static let maxLogEntries = 400

  enum Key {
    static let selection = "selection"
    static let shieldedSince = "shieldedSince"
    static let activeUntil = "activeUntil"
    static let breakUntil = "breakUntil"
    static let breaksUsed = "breaksUsed"
    static let suppressedUntil = "suppressedUntil"
    static let lastError = "lastError"
    static let log = "nightLog"
  }

  static var defaults: UserDefaults? { UserDefaults(suiteName: appGroup) }
  static var store: ManagedSettingsStore { ManagedSettingsStore(named: storeName) }

  static func nightActivity(_ id: String) -> DeviceActivityName { DeviceActivityName("offswitch.\(id)") }
  static func isNight(_ name: DeviceActivityName) -> Bool { name.rawValue.hasPrefix(nightPrefix) }

  // MARK: Selection

  static func selection() -> FamilyActivitySelection? {
    guard let data = defaults?.data(forKey: Key.selection) else { return nil }
    return try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
  }

  static func saveSelection(_ selection: FamilyActivitySelection) throws {
    guard let defaults else { throw NightError.storageUnavailable }
    defaults.set(try JSONEncoder().encode(selection), forKey: Key.selection)
  }

  static func hasSelection() -> Bool {
    guard let s = selection() else { return false }
    return !(s.applicationTokens.isEmpty && s.categoryTokens.isEmpty && s.webDomainTokens.isEmpty)
  }

  // MARK: Shields

  static var isShielding: Bool {
    let shield = store.shield
    return shield.applications != nil || shield.applicationCategories != nil || shield.webDomains != nil
  }

  /// Applies the saved selection. Returns false (and clears everything) when nothing is selected.
  @discardableResult
  static func applyShields() -> Bool {
    guard let s = selection(), hasSelection() else {
      clearShields()
      return false
    }
    let store = self.store
    store.shield.applications = s.applicationTokens.isEmpty ? nil : s.applicationTokens
    store.shield.applicationCategories = s.categoryTokens.isEmpty ? nil : .specific(s.categoryTokens)
    store.shield.webDomains = s.webDomainTokens.isEmpty ? nil : s.webDomainTokens
    return true
  }

  static func clearShields() { store.clearAllSettings() }

  // MARK: Dates

  static func date(_ key: String) -> Date? {
    guard let t = defaults?.object(forKey: key) as? Double else { return nil }
    return Date(timeIntervalSince1970: t)
  }

  static func setDate(_ key: String, _ value: Date?) {
    if let value { defaults?.set(value.timeIntervalSince1970, forKey: key) } else { defaults?.removeObject(forKey: key) }
  }

  // MARK: Night lifecycle

  /// Starts or continues a shielded night. A scheduled start is ignored while the user has ended tonight.
  @discardableResult
  static func beginNight(manual: Bool, until: Date?, now: Date = Date()) -> Bool {
    if !manual, let suppressed = date(Key.suppressedUntil), suppressed > now { return false }
    if manual { setDate(Key.suppressedUntil, nil) }
    guard applyShields() else { return false }
    setDate(Key.breakUntil, nil)
    if date(Key.shieldedSince) == nil {
      setDate(Key.shieldedSince, now)
      defaults?.set(0, forKey: Key.breaksUsed)
      openEntry(start: now, manual: manual)
    }
    if let until, until > (date(Key.activeUntil) ?? .distantPast) { setDate(Key.activeUntil, until) }
    return true
  }

  /// Releases every shield and closes the log entry. Safe to call when nothing is active.
  static func endNight(endedBy: String, now: Date = Date()) {
    clearShields()
    if date(Key.shieldedSince) != nil { closeEntry(end: now, endedBy: endedBy) }
    for key in [Key.shieldedSince, Key.activeUntil, Key.breakUntil] { defaults?.removeObject(forKey: key) }
    defaults?.set(0, forKey: Key.breaksUsed)
  }

  /// Called when any night or manual interval ends. A longer lock that is still running keeps going.
  static func intervalEnded(now: Date = Date()) {
    if let until = date(Key.activeUntil), until.timeIntervalSince(now) > 60 { return }
    endNight(endedBy: "schedule", now: now)
  }

  /// Lifts shields for a short break. The return is a DeviceActivity warning, so it fires even if the app is closed.
  /// If the return cannot be scheduled the break is still granted (fail open) and `breakReturnNotScheduled` is thrown.
  static func startBreak(minutes: Int, maxBreaks: Int, now: Date = Date()) throws {
    guard date(Key.shieldedSince) != nil else { throw NightError.notActive }
    let used = defaults?.integer(forKey: Key.breaksUsed) ?? 0
    guard used < maxBreaks else { throw NightError.noBreaksLeft }
    guard minutes > 0, minutes < 15 else { throw NightError.invalidBreak }

    // DeviceActivity intervals must last at least 15 minutes, so the return is a warning before a 16-minute interval ends.
    let window = 16
    let schedule = DeviceActivitySchedule(
      intervalStart: components(now),
      intervalEnd: components(now.addingTimeInterval(TimeInterval(window * 60))),
      repeats: false,
      warningTime: DateComponents(minute: window - minutes)
    )
    let center = DeviceActivityCenter()
    center.stopMonitoring([breakActivity])
    var scheduled = true
    do { try center.startMonitoring(breakActivity, during: schedule) } catch { scheduled = false }

    clearShields()
    setDate(Key.breakUntil, now.addingTimeInterval(TimeInterval(minutes * 60)))
    defaults?.set(used + 1, forKey: Key.breaksUsed)
    if !scheduled { throw NightError.breakReturnNotScheduled }
  }

  static func endBreak() {
    defaults?.removeObject(forKey: Key.breakUntil)
    if date(Key.shieldedSince) != nil { applyShields() }
  }

  /// The next end of a monitored activity's interval, used to show when apps come back.
  static func endDate(of activity: DeviceActivityName, after now: Date = Date()) -> Date? {
    guard let end = DeviceActivityCenter().schedule(for: activity)?.intervalEnd else { return nil }
    return Calendar.current.nextDate(after: now, matching: end, matchingPolicy: .nextTime)
  }

  static func components(_ date: Date) -> DateComponents {
    Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: date)
  }

  // MARK: Log of shielded periods (read by the app for Progress)

  struct Entry: Codable {
    var id: String
    var start: Double
    var end: Double?
    var endedBy: String?
    var manual: Bool

    var dictionary: [String: Any] {
      ["id": id, "start": start, "end": end ?? NSNull(), "endedBy": endedBy ?? NSNull(), "manual": manual]
    }
  }

  static func entries() -> [Entry] {
    guard let data = defaults?.data(forKey: Key.log) else { return [] }
    return (try? JSONDecoder().decode([Entry].self, from: data)) ?? []
  }

  private static func save(_ entries: [Entry]) {
    guard let data = try? JSONEncoder().encode(Array(entries.suffix(maxLogEntries))) else { return }
    defaults?.set(data, forKey: Key.log)
  }

  private static func openEntry(start: Date, manual: Bool) {
    var all = entries()
    let ms = (start.timeIntervalSince1970 * 1000).rounded()
    all.append(Entry(id: String(Int64(ms)), start: ms, end: nil, endedBy: nil, manual: manual))
    save(all)
  }

  private static func closeEntry(end: Date, endedBy: String) {
    var all = entries()
    guard let i = all.lastIndex(where: { $0.end == nil }) else { return }
    all[i].end = (end.timeIntervalSince1970 * 1000).rounded()
    all[i].endedBy = endedBy
    save(all)
  }
}

enum NightError: LocalizedError {
  case notActive, noBreaksLeft, invalidBreak, nothingSelected, notAuthorized, storageUnavailable, breakReturnNotScheduled

  var errorDescription: String? {
    switch self {
    case .notActive: return "Night Lock isn't on right now."
    case .noBreaksLeft: return "You've used tonight's breaks."
    case .invalidBreak: return "Breaks must be shorter than 15 minutes."
    case .nothingSelected: return "Choose at least one app or category for Night Lock."
    case .notAuthorized: return "Allow Screen Time access for OffSwitch first."
    case .storageUnavailable: return "OffSwitch couldn't open its shared storage. Reinstalling the app may fix this."
    case .breakReturnNotScheduled: return "Your break started, but Night Lock couldn't schedule its return. Open OffSwitch when you're done to turn it back on."
    }
  }
}
