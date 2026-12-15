import ManagedSettings
import ManagedSettingsUI
import UIKit

/// The calm screen people see when they open a quieted app at night.
final class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  /// Rescue blue (#2563EB) on jet black, matching the app.
  private let blue = UIColor(red: 0.145, green: 0.388, blue: 0.922, alpha: 1)
  private let ink = UIColor(red: 0, green: 0, blue: 0, alpha: 0.96)

  override func configuration(shielding application: Application) -> ShieldConfiguration {
    make(name: application.localizedDisplayName)
  }

  override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration {
    make(name: application.localizedDisplayName)
  }

  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
    make(name: webDomain.domain)
  }

  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration {
    make(name: webDomain.domain)
  }

  private func make(name: String?) -> ShieldConfiguration {
    let used = NightShared.defaults?.integer(forKey: NightShared.Key.breaksUsed) ?? 0
    let left = max(0, NightShared.maxBreaks - used)
    return ShieldConfiguration(
      backgroundBlurStyle: .systemUltraThinMaterialDark,
      backgroundColor: ink,
      icon: UIImage(systemName: "moon.zzz.fill")?.withTintColor(blue, renderingMode: .alwaysOriginal),
      title: ShieldConfiguration.Label(text: "You've been rescued.", color: .white),
      subtitle: ShieldConfiguration.Label(
        text: "\(name ?? "This app") is off until morning so you can sleep.",
        color: UIColor(white: 0.82, alpha: 1)
      ),
      primaryButtonLabel: ShieldConfiguration.Label(text: "Back to sleep", color: .white),
      primaryButtonBackgroundColor: blue,
      secondaryButtonLabel: left > 0
        ? ShieldConfiguration.Label(text: "\(NightShared.breakMinutes)-minute break (\(left) left)", color: UIColor(white: 0.82, alpha: 1))
        : nil
    )
  }
}
