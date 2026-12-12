import ManagedSettings

/// Handles the shield's buttons: close the app, or take one of tonight's short breaks.
final class ShieldActionExtension: ShieldActionDelegate {
  override func handle(action: ShieldAction, for application: ApplicationToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
    completionHandler(respond(to: action))
  }

  override func handle(action: ShieldAction, for webDomain: WebDomainToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
    completionHandler(respond(to: action))
  }

  override func handle(action: ShieldAction, for category: ActivityCategoryToken, completionHandler: @escaping (ShieldActionResponse) -> Void) {
    completionHandler(respond(to: action))
  }

  private func respond(to action: ShieldAction) -> ShieldActionResponse {
    switch action {
    case .primaryButtonPressed:
      return .close
    case .secondaryButtonPressed:
      // A break is granted even if its return can't be scheduled (fail open); the app restores Night Lock on next launch.
      try? NightShared.startBreak(minutes: NightShared.breakMinutes, maxBreaks: NightShared.maxBreaks)
      return .defer
    @unknown default:
      return .close
    }
  }
}
