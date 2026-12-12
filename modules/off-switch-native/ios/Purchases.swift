import Foundation
import StoreKit

/// StoreKit 2 is the only authority on entitlement. Nothing is cached or assumed.
enum Purchases {
  static let productIDs: Set<String> = ["app.offswitch.premium.yearly", "app.offswitch.premium.monthly"]

  static func products(_ ids: [String]) async throws -> [[String: Any]] {
    let products = try await Product.products(for: ids)
    var out: [[String: Any]] = []
    for p in products.sorted(by: { $0.price > $1.price }) {
      guard let sub = p.subscription else { continue }
      let yearly = sub.subscriptionPeriod.unit == .year
      var trialDays: Any = NSNull()
      if let intro = sub.introductoryOffer, intro.paymentMode == .freeTrial {
        trialDays = intro.period.value * days(intro.period.unit)
      }
      out.append([
        "id": p.id,
        "title": p.displayName,
        "displayPrice": p.displayPrice,
        "price": NSDecimalNumber(decimal: p.price).doubleValue,
        "period": yearly ? "year" : "month",
        "monthlyEquivalent": yearly ? (p.price / 12).formatted(p.priceFormatStyle) : NSNull(),
        "trialDays": trialDays,
        "eligibleForTrial": await sub.isEligibleForIntroOffer,
      ])
    }
    return out
  }

  static func purchase(_ id: String) async throws -> [String: Any] {
    guard let product = try await Product.products(for: [id]).first else {
      return ["kind": "failed", "message": "This plan isn't available right now."]
    }
    switch try await product.purchase() {
    case .success(let verification):
      switch verification {
      case .verified(let transaction):
        await transaction.finish()
        return ["kind": "purchased"]
      case .unverified(_, let error):
        return ["kind": "failed", "message": "The App Store couldn't verify this purchase. \(error.localizedDescription)"]
      }
    case .userCancelled:
      return ["kind": "cancelled"]
    case .pending:
      return ["kind": "pending"]
    @unknown default:
      return ["kind": "failed", "message": "The App Store returned an unexpected result."]
    }
  }

  static func restore() async throws -> [String: Any] {
    try await AppStore.sync()
    return await entitlement()
  }

  static func entitlement() async -> [String: Any] {
    var best: Transaction?
    for await result in Transaction.currentEntitlements {
      guard case .verified(let t) = result, productIDs.contains(t.productID), t.revocationDate == nil else { continue }
      if let expires = t.expirationDate, expires < Date() { continue }
      if best == nil || (t.expirationDate ?? .distantFuture) > (best?.expirationDate ?? .distantFuture) { best = t }
    }
    guard let t = best else { return ["kind": "none"] }
    return [
      "kind": "active",
      "productId": t.productID,
      "expiresAt": t.expirationDate.map { $0.timeIntervalSince1970 * 1000 } ?? NSNull(),
      "willRenew": await willRenew(t) ?? NSNull(),
    ]
  }

  private static func willRenew(_ t: Transaction) async -> Bool? {
    guard let product = try? await Product.products(for: [t.productID]).first,
          let statuses = try? await product.subscription?.status else { return nil }
    for status in statuses {
      if case .verified(let info) = status.renewalInfo, info.currentProductID == t.productID || info.originalTransactionID == t.originalID {
        return info.willAutoRenew
      }
    }
    return nil
  }

  /// Finishes transactions that arrive outside a purchase (renewals, Ask to Buy approvals, refunds) and reports entitlement.
  static func listen(_ onChange: @escaping ([String: Any]) -> Void) -> Task<Void, Never> {
    Task.detached(priority: .background) {
      for await update in Transaction.updates {
        if case .verified(let transaction) = update { await transaction.finish() }
        onChange(await entitlement())
      }
    }
  }

  private static func days(_ unit: Product.SubscriptionPeriod.Unit) -> Int {
    switch unit {
    case .day: return 1
    case .week: return 7
    case .month: return 30
    case .year: return 365
    @unknown default: return 1
    }
  }
}
