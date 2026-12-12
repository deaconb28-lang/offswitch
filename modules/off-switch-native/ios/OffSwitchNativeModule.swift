import ExpoModulesCore
import Foundation

struct IntervalRecord: Record {
  @Field var id: String = ""
  @Field var startWeekday: Int = 1
  @Field var startHour: Int = 0
  @Field var startMinute: Int = 0
  @Field var endWeekday: Int = 1
  @Field var endHour: Int = 0
  @Field var endMinute: Int = 0

  var interval: WeeklyInterval {
    WeeklyInterval(id: id, startWeekday: startWeekday, startHour: startHour, startMinute: startMinute, endWeekday: endWeekday, endHour: endHour, endMinute: endMinute)
  }
}

/// Carries a human-readable message to JavaScript as the error's message.
final class OffSwitchException: GenericException<String>, @unchecked Sendable {
  override var reason: String { param }
}

private func bridged<T>(_ body: () throws -> T) throws -> T {
  do { return try body() } catch let error as NightError { throw OffSwitchException(error.errorDescription ?? "Night Lock error") }
}

public class OffSwitchNativeModule: Module {
  private let haptics = BreathHaptics()
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("OffSwitchNative")
    Events("onEntitlementChange")

    OnCreate {
      self.updates = Purchases.listen { [weak self] entitlement in self?.sendEvent("onEntitlementChange", entitlement) }
    }
    OnDestroy {
      self.updates?.cancel()
      self.haptics.stop()
    }

    // MARK: Night Lock

    Function("isScreenTimeSupported") { true }
    Function("nightStatus") { NightEngine.status() }

    AsyncFunction("requestAuthorization") { () async throws -> String in
      try await NightEngine.requestAuthorization()
    }

    AsyncFunction("presentAppPicker") { (promise: Promise) in
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        promise.reject(OffSwitchException("There is no screen to show the app picker from."))
        return
      }
      AppPicker.present(from: presenter) { selection in
        if let selection {
          do {
            try NightShared.saveSelection(selection)
            NightEngine.selectionChanged()
          } catch {
            promise.reject(OffSwitchException("Your app choices couldn't be saved. \(error.localizedDescription)"))
            return
          }
        }
        promise.resolve(NightEngine.status()["selection"])
      }
    }.runOnQueue(.main)

    AsyncFunction("syncSchedule") { (intervals: [IntervalRecord]) -> [String: Any] in
      NightEngine.sync(intervals.map(\.interval))
    }
    AsyncFunction("activateNow") { (untilMs: Double) throws -> [String: Any] in
      try bridged { try NightEngine.activateNow(until: Date(timeIntervalSince1970: untilMs / 1000)) }
    }
    AsyncFunction("startBreak") { (minutes: Int, maxBreaks: Int) throws -> [String: Any] in
      try bridged { try NightShared.startBreak(minutes: minutes, maxBreaks: maxBreaks) }
      return NightEngine.status()
    }
    AsyncFunction("endTonight") { () -> [String: Any] in NightEngine.endTonight() }
    AsyncFunction("reconcile") { () -> [String: Any] in NightEngine.reconcile() }
    Function("nightLog") { NightShared.entries().map(\.dictionary) }
    AsyncFunction("resetAll") { NightEngine.resetAll() }

    // MARK: StoreKit

    AsyncFunction("products") { (ids: [String]) async throws -> [[String: Any]] in try await Purchases.products(ids) }
    AsyncFunction("purchase") { (id: String) async throws -> [String: Any] in try await Purchases.purchase(id) }
    AsyncFunction("restorePurchases") { () async throws -> [String: Any] in try await Purchases.restore() }
    AsyncFunction("entitlement") { () async -> [String: Any] in await Purchases.entitlement() }

    // MARK: Health

    Function("isHealthAvailable") { HealthSleep.available }
    AsyncFunction("requestHealthAccess") { () async throws in try await HealthSleep.requestAccess() }
    AsyncFunction("sleepSamples") { (sinceMs: Double) async throws -> [[String: Double]] in
      try await HealthSleep.samples(since: Date(timeIntervalSince1970: sinceMs / 1000))
    }

    // MARK: Haptics

    Function("playBreathHaptic") { (kind: String, seconds: Double) in self.haptics.play(kind: kind, seconds: seconds) }
    Function("stopHaptics") { self.haptics.stop() }
  }
}
