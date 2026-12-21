import ARKit
import ExpoModulesCore
import SceneKit
import simd

public class VinTravelSpatialArModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VinTravelSpatialAr")
    View(SpatialArView.self) {
      Events("onTracking")
      Prop("bearing") { (view: SpatialArView, value: Double?) in view.bearing = value }
      Prop("anchorRequest") { (view: SpatialArView, value: Int) in view.anchorRequest = value }
    }
  }
}

final class SpatialArView: ExpoView, ARSessionDelegate {
  private let scene = ARSCNView()
  private let onTracking = EventDispatcher()
  private var anchor: ARAnchor?
  private var markerOrigin: SIMD2<Float>?
  private var placedRequest: Int?
  private var lastUpdate: TimeInterval = 0
  var bearing: Double?
  var anchorRequest = 0

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    scene.session.delegate = self
    scene.session.delegateQueue = .main
    addSubview(scene)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    scene.frame = bounds
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else {
      scene.session.pause()
      return
    }
    guard ARWorldTrackingConfiguration.isSupported else {
      onTracking(["status": "unsupported"])
      return
    }
    let configuration = ARWorldTrackingConfiguration()
    configuration.worldAlignment = .gravity
    configuration.isAutoFocusEnabled = true
    anchor = nil
    markerOrigin = nil
    placedRequest = nil
    lastUpdate = 0
    scene.session.run(configuration, options: [.resetTracking, .removeExistingAnchors])
    onTracking(["status": "scanning"])
  }

  func session(_ session: ARSession, didUpdate frame: ARFrame) {
    guard window != nil && frame.timestamp - lastUpdate >= 0.08 else { return }
    lastUpdate = frame.timestamp
    guard case .normal = frame.camera.trackingState else {
      onTracking(["status": "scanning"])
      return
    }
    let camera = frame.camera.transform
    let cameraPosition = SIMD2<Float>(camera.columns.3.x, camera.columns.3.z)
    let moved = markerOrigin.map { simd_distance(cameraPosition, $0) >= 2.5 } ?? false
    if (placedRequest != anchorRequest || moved),
       let bearing, let transform = markerTransform(camera, bearing: bearing) {
      if let previous = anchor { session.remove(anchor: previous) }
      let marker = ARAnchor(transform: transform)
      session.add(anchor: marker)
      anchor = marker
      markerOrigin = cameraPosition
      placedRequest = anchorRequest
    }
    guard let anchor,
          let marker = frame.anchors.first(where: { $0.identifier == anchor.identifier }),
          bounds.width > 0, bounds.height > 0 else {
      onTracking(["status": "tracking", "anchored": false])
      return
    }
    let point = marker.transform.columns.3
    let cameraPoint = simd_inverse(camera) * point
    let projected = scene.projectPoint(SCNVector3(point.x, point.y, point.z))
    let x = Double(projected.x) / Double(bounds.width)
    let y = Double(projected.y) / Double(bounds.height)
    let visible = cameraPoint.z < -0.15 && x.isFinite && y.isFinite
      && x > 0.05 && x < 0.95 && y > 0.04 && y < 0.96
    if visible {
      onTracking(["status": "tracking", "anchored": true, "x": x, "y": y])
    } else {
      onTracking(["status": "tracking", "anchored": true])
    }
  }

  func session(_ session: ARSession, didFailWithError error: Error) {
    onTracking(["status": "unavailable"])
  }

  func sessionWasInterrupted(_ session: ARSession) {
    onTracking(["status": "scanning"])
  }

  private func markerTransform(_ camera: simd_float4x4, bearing: Double) -> simd_float4x4? {
    let forward = SIMD2<Float>(-camera.columns.2.x, -camera.columns.2.z)
    guard simd_length(forward) > 0.35 else { return nil }
    let facing = simd_normalize(forward)
    let right = SIMD2<Float>(-facing.y, facing.x)
    let angle = Float(bearing * .pi / 180)
    let offset = (facing * cos(angle) + right * sin(angle)) * 4
    var transform = matrix_identity_float4x4
    transform.columns.3 = camera.columns.3 + SIMD4<Float>(offset.x, -0.2, offset.y, 0)
    return transform
  }
}
