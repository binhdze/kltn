package vn.vintravel.spatialar

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VinTravelSpatialArModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VinTravelSpatialAr")
    View(SpatialArView::class) {
      Events("onTracking")
      Prop("bearing") { view: SpatialArView, value: Double? -> view.bearing = value }
      Prop("anchorRequest") { view: SpatialArView, value: Int -> view.anchorRequest = value }
    }
  }
}
