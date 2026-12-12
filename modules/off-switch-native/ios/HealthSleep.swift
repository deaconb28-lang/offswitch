import Foundation
import HealthKit

/// Optional, read-only access to recorded sleep. OffSwitch never writes to Health or estimates sleep.
enum HealthSleep {
  private static let store = HKHealthStore()
  private static let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis)!
  private static let asleep: Set<Int> = [
    HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue,
    HKCategoryValueSleepAnalysis.asleepCore.rawValue,
    HKCategoryValueSleepAnalysis.asleepDeep.rawValue,
    HKCategoryValueSleepAnalysis.asleepREM.rawValue,
  ]

  static var available: Bool { HKHealthStore.isHealthDataAvailable() }

  static func requestAccess() async throws {
    try await store.requestAuthorization(toShare: [], read: [sleepType])
  }

  /// Asleep samples since `since`. iOS hides whether read access was denied, so denial looks like no data.
  static func samples(since: Date) async throws -> [[String: Double]] {
    let predicate = HKQuery.predicateForSamples(withStart: since, end: Date())
    let sort = [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]
    return try await withCheckedThrowingContinuation { continuation in
      let query = HKSampleQuery(sampleType: sleepType, predicate: predicate, limit: HKObjectQueryNoLimit, sortDescriptors: sort) { _, results, error in
        if let error {
          continuation.resume(throwing: error)
          return
        }
        let out = (results as? [HKCategorySample] ?? [])
          .filter { asleep.contains($0.value) }
          .map { ["start": $0.startDate.timeIntervalSince1970 * 1000, "end": $0.endDate.timeIntervalSince1970 * 1000] }
        continuation.resume(returning: out)
      }
      store.execute(query)
    }
  }
}
