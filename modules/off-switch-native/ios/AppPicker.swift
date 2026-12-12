import FamilyControls
import SwiftUI
import UIKit

private final class PickerModel: ObservableObject {
  @Published var selection: FamilyActivitySelection
  init(_ selection: FamilyActivitySelection) { self.selection = selection }
}

private struct NightAppPicker: View {
  @ObservedObject var model: PickerModel
  let onDone: () -> Void
  let onCancel: () -> Void

  var body: some View {
    NavigationStack {
      FamilyActivityPicker(selection: $model.selection)
        .navigationTitle("Quiet at night")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) { Button("Cancel", action: onCancel) }
          ToolbarItem(placement: .confirmationAction) { Button("Done", action: onDone).fontWeight(.semibold) }
        }
    }
    .preferredColorScheme(.dark)
    .tint(Color(red: 0.965, green: 0.659, blue: 0.322))
  }
}

/// Presents Apple's FamilyActivityPicker. Completion receives the new selection, or nil when cancelled.
enum AppPicker {
  private final class Box { weak var controller: UIViewController? }

  @MainActor
  static func present(from presenter: UIViewController, completion: @escaping (FamilyActivitySelection?) -> Void) {
    let model = PickerModel(NightShared.selection() ?? FamilyActivitySelection())
    let box = Box()
    let finish: (FamilyActivitySelection?) -> Void = { result in
      box.controller?.dismiss(animated: true) { completion(result) }
    }
    let host = UIHostingController(rootView: NightAppPicker(model: model, onDone: { finish(model.selection) }, onCancel: { finish(nil) }))
    host.isModalInPresentation = true
    box.controller = host
    presenter.present(host, animated: true)
  }
}
