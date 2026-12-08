Pod::Spec.new do |s|
  s.name           = 'ApplePlaces'
  s.version        = '1.0.0'
  s.summary        = 'Apple Maps place search and travel times'
  s.description    = 'MKLocalSearch and MKDirections for Timelines'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'MapKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
