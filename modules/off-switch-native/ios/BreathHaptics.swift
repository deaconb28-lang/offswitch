import CoreHaptics
import Foundation

/// A continuous haptic that swells on the in-breath and fades on the out-breath, felt with the phone on the chest.
final class BreathHaptics {
  private var engine: CHHapticEngine?
  private var player: CHHapticAdvancedPatternPlayer?
  private let supported = CHHapticEngine.capabilitiesForHardware().supportsHaptics

  func play(kind: String, seconds: Double) {
    guard supported, seconds > 0 else { return }
    do {
      let engine = try ensureEngine()
      try? player?.stop(atTime: CHHapticTimeImmediate)
      player = try engine.makeAdvancedPlayer(with: try pattern(kind: kind, seconds: min(seconds, 30)))
      try player?.start(atTime: CHHapticTimeImmediate)
    } catch {
      NSLog("OffSwitch haptics unavailable: %@", error.localizedDescription)
      self.engine = nil
    }
  }

  func stop() {
    try? player?.stop(atTime: CHHapticTimeImmediate)
    player = nil
    engine?.stop()
    engine = nil
  }

  private func pattern(kind: String, seconds: Double) throws -> CHHapticPattern {
    if kind == "hold" {
      let tap = CHHapticEvent(
        eventType: .hapticTransient,
        parameters: [.init(parameterID: .hapticIntensity, value: 0.25), .init(parameterID: .hapticSharpness, value: 0.1)],
        relativeTime: 0
      )
      return try CHHapticPattern(events: [tap], parameters: [])
    }
    let rising = kind == "in"
    let hum = CHHapticEvent(
      eventType: .hapticContinuous,
      parameters: [.init(parameterID: .hapticIntensity, value: 1), .init(parameterID: .hapticSharpness, value: 0.06)],
      relativeTime: 0,
      duration: seconds
    )
    let curve = CHHapticParameterCurve(
      parameterID: .hapticIntensityControl,
      controlPoints: [
        .init(relativeTime: 0, value: rising ? 0.06 : 0.5),
        .init(relativeTime: seconds, value: rising ? 0.5 : 0.03),
      ],
      relativeTime: 0
    )
    return try CHHapticPattern(events: [hum], parameterCurves: [curve])
  }

  private func ensureEngine() throws -> CHHapticEngine {
    if let engine { return engine }
    let engine = try CHHapticEngine()
    engine.playsHapticsOnly = true
    engine.isAutoShutdownEnabled = true
    engine.resetHandler = { [weak self] in self?.engine = nil }
    engine.stoppedHandler = { [weak self] _ in self?.engine = nil }
    try engine.start()
    self.engine = engine
    return engine
  }
}
