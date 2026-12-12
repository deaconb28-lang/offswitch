import ManagedSettings
import ManagedSettingsUI
import UIKit

/// The calm screen people see when they open a quieted app at night.
final class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  private let amber = UIColor(red: 0.965, green: 0.659, blue: 0.322, alpha: 1)
  private let navy = UIColor(red: 0.067, green: 0.09, blue: 0.157, alpha: 0.96)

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
      backgroundColor: navy,
      icon: UIImage(systemName: "lock.fill")?.withTintColor(amber, renderingMode: .alwaysOriginal),
      title: ShieldConfiguration.Label(text: "Rest time.", color: .white),
      subtitle: ShieldConfiguration.Label(
        text: "\(name ?? "This app") is locked to help you sleep. It comes back in the morning.",
        color: UIColor(white: 0.82, alpha: 1)
      ),
      primaryButtonLabel: ShieldConfiguration.Label(text: "Close & sleep", color: UIColor(red: 0.17, green: 0.09, blue: 0.02, alpha: 1)),
      primaryButtonBackgroundColor: amber,
      secondaryButtonLabel: left > 0
        ? ShieldConfiguration.Label(text: "\(NightShared.breakMinutes)-minute break (\(left) left)", color: amber)
        : nil
    )
  }
}
