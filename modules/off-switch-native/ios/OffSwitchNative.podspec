Pod::Spec.new do |s|
  s.name           = 'OffSwitchNative'
  s.version        = '1.0.0'
  s.summary        = 'Screen Time, StoreKit, HealthKit and haptics bridge for OffSwitch'
  s.description    = 'Night Lock scheduling with FamilyControls, DeviceActivity and ManagedSettings; StoreKit 2 entitlements; read-only HealthKit sleep; Core Haptics breathing.'
  s.author         = 'OffSwitch'
  s.homepage       = 'https://offswitch.app'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'FamilyControls', 'ManagedSettings', 'DeviceActivity', 'StoreKit', 'HealthKit', 'CoreHaptics', 'SwiftUI'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = "**/*.{h,m,mm,swift}"
end
