Pod::Spec.new do |s|
  s.name           = 'VinTravelSpatialAr'
  s.version        = '1.0.0'
  s.summary        = 'ARKit spatial navigation for VinTravel'
  s.homepage       = 'https://github.com/binhdze/KLTN_DAT_BINH'
  s.license        = { :type => 'Proprietary' }
  s.author         = 'VinTravel'
  s.source         = { :git => 'https://github.com/binhdze/KLTN_DAT_BINH.git' }
  s.platforms      = { :ios => '16.4' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'ARKit', 'SceneKit'
  s.source_files   = '**/*.swift'
end
