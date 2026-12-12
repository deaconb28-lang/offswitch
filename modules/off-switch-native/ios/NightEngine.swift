import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

struct WeeklyInterval {
  let id: String
  let startWeekday: Int
  let startHour: Int
  let startMinute: Int
  let endWeekday: Int
  let endHour: Int
  let endMinute: Int

  var start: DateComponents { DateComponents(hour: startHour, minute: startMinute, weekday: startWeekday) }
  var end: DateComponents { DateComponents(hour: endHour, minute: endMinute, weekday: endWeekday) }

  /// The end of the occurrence that contains `now`, or nil when `now` is outside the interval.
  func endIfCovering(_ now: Date, calendar: Calendar = .current) -> Date? {
    guard let lastStart = calendar.nextDate(after: now, matching: start, matchingPolicy: .nextTime, direction: .backward),
          let nextEnd = calendar.nextDate(after: lastStart, matching: end, matchingPolicy: .nextTime),
          now < nextEnd else { return nil }
    return nextEnd
  }
}

/// App-side Night Lock control. Native state here is the only authority on real restrictions.
enum NightEngine {
  private static let center = DeviceActivityCenter()
  private typealias Key = NightShared.Key

  static func authorization() -> String {
    switch AuthorizationCenter.shared.authorizationStatus {
    case .approved: return "approved"
    case .denied: return "denied"
    default: return "notDetermined"
    }
  }

  static func status() -> [String: Any] {
    let s = NightShared.selection()
    let ms: (String) -> Any = { key in NightShared.date(key).map { $0.timeIntervalSince1970 * 1000 } ?? NSNull() }
    return [
      "authorization": authorization(),
      "selection": [
        "apps": s?.applicationTokens.count ?? 0,
        "categories": s?.categoryTokens.count ?? 0,
        "domains": s?.webDomainTokens.count ?? 0,
      ],
      "scheduledNights": center.activities.filter(NightShared.isNight).count,
      "shielding": NightShared.isShielding,
      "shieldedSince": ms(Key.shieldedSince),
      "activeUntil": ms(Key.activeUntil),
      "breakUntil": ms(Key.breakUntil),
      "breaksUsed": NightShared.defaults?.integer(forKey: Key.breaksUsed) ?? 0,
      "lastError": NightShared.defaults?.string(forKey: Key.lastError) ?? NSNull(),
    ]
  }

  @MainActor
  static func requestAuthorization() async throws -> String {
    do {
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
    } catch let error as FamilyControlsError where error == .authorizationCanceled {
      // Declining is a choice, not a failure: the returned status says what happened.
    }
    return authorization()
  }

  /// Replaces every repeating night. Fails open: if any interval is rejected, nothing stays scheduled or shielded.
  static func sync(_ intervals: [WeeklyInterval], now: Date = Date()) -> [String: Any] {
    center.stopMonitoring(center.activities.filter(NightShared.isNight))
    var failure: String?
    for interval in intervals {
      do {
        try center.startMonitoring(NightShared.nightActivity(interval.id), during: DeviceActivitySchedule(intervalStart: interval.start, intervalEnd: interval.end, repeats: true))
      } catch {
        failure = error.localizedDescription
        break
      }
    }

    if let failure {
      center.stopMonitoring(center.activities.filter(NightShared.isNight) + [NightShared.manualActivity, NightShared.breakActivity])
      NightShared.endNight(endedBy: "failsafe", now: now)
      NightShared.defaults?.set("Night Lock could not be scheduled (\(failure)). Your apps are not restricted.", forKey: Key.lastError)
      return status()
    }

    NightShared.defaults?.removeObject(forKey: Key.lastError)
    let coveringEnd = intervals.lazy.compactMap { $0.endIfCovering(now) }.first
    let manualRunning = center.activities.contains(NightShared.manualActivity)
    if let coveringEnd, NightShared.date(Key.shieldedSince) == nil {
      // Edited mid-night: honor the new schedule now (unless the user ended tonight).
      NightShared.beginNight(manual: false, until: coveringEnd, now: now)
    } else if coveringEnd == nil, !manualRunning, NightShared.date(Key.shieldedSince) != nil {
      // The new schedule no longer covers this moment, and no other event would release the shield.
      NightShared.endNight(endedBy: "schedule", now: now)
    }
    return status()
  }

  /// Starts Night Lock now. Fails closed: if the release cannot be scheduled, nothing is shielded.
  static func activateNow(until: Date, now: Date = Date()) throws -> [String: Any] {
    guard authorization() == "approved" else { throw NightError.notAuthorized }
    guard NightShared.hasSelection() else { throw NightError.nothingSelected }
    center.stopMonitoring([NightShared.manualActivity])
    let schedule = DeviceActivitySchedule(intervalStart: NightShared.components(now), intervalEnd: NightShared.components(until), repeats: false)
    try center.startMonitoring(NightShared.manualActivity, during: schedule)
    NightShared.beginNight(manual: true, until: until, now: now)
    return status()
  }

  /// The always-available exit. Scheduled nights resume at the next bedtime.
  static func endTonight(now: Date = Date()) -> [String: Any] {
    let until = NightShared.date(Key.activeUntil) ?? now.addingTimeInterval(60)
    center.stopMonitoring([NightShared.manualActivity, NightShared.breakActivity])
    NightShared.endNight(endedBy: "user", now: now)
    NightShared.setDate(Key.suppressedUntil, until)
    return status()
  }

  /// Safety net for missed extension callbacks, expired breaks and revoked permission. Runs on launch and foreground.
  static func reconcile(now: Date = Date()) -> [String: Any] {
    guard authorization() == "approved" else {
      if NightShared.date(Key.shieldedSince) != nil || NightShared.isShielding { NightShared.endNight(endedBy: "failsafe", now: now) }
      return status()
    }
    if let breakUntil = NightShared.date(Key.breakUntil), breakUntil <= now { NightShared.endBreak() }
    if let until = NightShared.date(Key.activeUntil), until <= now, NightShared.date(Key.shieldedSince) != nil {
      NightShared.endNight(endedBy: "schedule", now: now)
    }
    if NightShared.date(Key.shieldedSince) == nil, NightShared.isShielding { NightShared.clearShields() }
    return status()
  }

  /// A new selection takes effect immediately during an active night.
  static func selectionChanged() {
    guard NightShared.date(Key.shieldedSince) != nil, NightShared.date(Key.breakUntil) == nil else { return }
    NightShared.applyShields()
  }

  static func resetAll() {
    center.stopMonitoring()
    NightShared.clearShields()
    if let defaults = NightShared.defaults {
      for key in [Key.selection, Key.shieldedSince, Key.activeUntil, Key.breakUntil, Key.breaksUsed, Key.suppressedUntil, Key.lastError, Key.log] {
        defaults.removeObject(forKey: key)
      }
    }
  }
}
