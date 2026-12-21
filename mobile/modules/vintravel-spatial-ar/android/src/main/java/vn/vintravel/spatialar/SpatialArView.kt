package vn.vintravel.spatialar

import android.content.Context
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.os.SystemClock
import android.view.Surface
import android.view.ViewGroup
import com.google.ar.core.Anchor
import com.google.ar.core.ArCoreApk
import com.google.ar.core.Camera
import com.google.ar.core.Config
import com.google.ar.core.Pose
import com.google.ar.core.Session
import com.google.ar.core.TrackingState
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

class SpatialArView(context: Context, appContext: AppContext) : ExpoView(context, appContext), GLSurfaceView.Renderer {
  private val onTracking by EventDispatcher()
  private val surface = GLSurfaceView(context)
  private val cameraTexture = CameraTexture()
  private val viewMatrix = FloatArray(16)
  private val projection = FloatArray(16)
  private val cameraPoint = FloatArray(4)
  private val projected = FloatArray(4)
  @Volatile var bearing: Double? = null
  @Volatile var anchorRequest = 0
  @Volatile private var session: Session? = null
  @Volatile private var rotation = Surface.ROTATION_0
  private var anchor: Anchor? = null
  private var markerOrigin: Pose? = null
  private var placedRequest: Int? = null
  private var geometry: Triple<Int, Int, Int>? = null
  private var textureBound = false
  private var pixelWidth = 0
  private var pixelHeight = 0
  private var lastEvent = 0L

  init {
    surface.setEGLContextClientVersion(2)
    surface.setRenderer(this)
    addView(surface, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    rotation = display?.rotation ?: Surface.ROTATION_0
    start(0)
  }

  private fun start(attempt: Int) {
    if (!isAttachedToWindow || session != null) return
    val availability = ArCoreApk.getInstance().checkAvailability(context)
    when {
      availability.isTransient && attempt < 12 -> {
        publish("scanning")
        postDelayed({ start(attempt + 1) }, 400)
      }
      availability == ArCoreApk.Availability.SUPPORTED_NOT_INSTALLED ||
        availability == ArCoreApk.Availability.SUPPORTED_APK_TOO_OLD -> publish("install_required")
      availability != ArCoreApk.Availability.SUPPORTED_INSTALLED -> publish("unsupported")
      else -> {
        var candidate: Session? = null
        try {
          candidate = Session(context)
          candidate.configure(Config(candidate).apply {
            planeFindingMode = Config.PlaneFindingMode.DISABLED
            focusMode = Config.FocusMode.AUTO
            updateMode = Config.UpdateMode.LATEST_CAMERA_IMAGE
          })
          candidate.resume()
          session = candidate
          surface.onResume()
          publish("scanning")
        } catch (error: Exception) {
          candidate?.close()
          publish("unavailable")
        }
      }
    }
  }

  override fun onDetachedFromWindow() {
    surface.onPause()
    val current = session
    session = null
    anchor?.detach()
    anchor = null
    markerOrigin = null
    placedRequest = null
    geometry = null
    textureBound = false
    current?.pause()
    if (current != null) Thread { current.close() }.start()
    super.onDetachedFromWindow()
  }

  override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
    GLES20.glClearColor(0f, 0f, 0f, 1f)
    try {
      cameraTexture.initialize()
      textureBound = false
      geometry = null
    } catch (_: IllegalStateException) {
      publish("unavailable")
    }
  }

  override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
    pixelWidth = width
    pixelHeight = height
    GLES20.glViewport(0, 0, width, height)
  }

  override fun onDrawFrame(gl: GL10?) {
    GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
    val current = session ?: return
    if (pixelWidth < 1 || pixelHeight < 1 || cameraTexture.id == 0) return
    try {
      if (!textureBound) {
        current.setCameraTextureName(cameraTexture.id)
        textureBound = true
      }
      val nextGeometry = Triple(rotation, pixelWidth, pixelHeight)
      if (geometry != nextGeometry) {
        current.setDisplayGeometry(rotation, pixelWidth, pixelHeight)
        geometry = nextGeometry
      }
      val frame = current.update()
      if (frame.timestamp != 0L) cameraTexture.draw(frame)
      val camera = frame.camera
      val now = SystemClock.elapsedRealtime()
      if (now - lastEvent < 80) return
      lastEvent = now
      if (camera.trackingState != TrackingState.TRACKING) {
        publish("scanning")
        return
      }
      val pose = camera.pose
      val origin = markerOrigin
      val moved = origin != null && hypot(pose.tx() - origin.tx(), pose.tz() - origin.tz()) >= 2.5f
      if (bearing != null && (placedRequest != anchorRequest || moved)) placeMarker(current, pose)
      projectMarker(camera)
    } catch (_: Exception) {
      if (SystemClock.elapsedRealtime() - lastEvent >= 500) {
        lastEvent = SystemClock.elapsedRealtime()
        publish("unavailable")
      }
    }
  }

  private fun placeMarker(current: Session, camera: Pose) {
    val offsetDegrees = bearing ?: return
    val forward = camera.rotateVector(floatArrayOf(0f, 0f, -1f))
    val magnitude = hypot(forward[0], forward[2])
    if (magnitude < 0.35f) return
    val x = forward[0] / magnitude
    val z = forward[2] / magnitude
    val angle = Math.toRadians(offsetDegrees)
    val dx = 4 * (x * cos(angle) - z * sin(angle))
    val dz = 4 * (z * cos(angle) + x * sin(angle))
    val next = current.createAnchor(Pose.makeTranslation(camera.tx() + dx.toFloat(), camera.ty() - 0.2f, camera.tz() + dz.toFloat()))
    anchor?.detach()
    anchor = next
    markerOrigin = camera
    placedRequest = anchorRequest
  }

  private fun projectMarker(camera: Camera) {
    val marker = anchor
    if (marker == null || marker.trackingState != TrackingState.TRACKING) {
      publish("tracking")
      return
    }
    val pose = marker.pose
    camera.getViewMatrix(viewMatrix, 0)
    camera.getProjectionMatrix(projection, 0, 0.1f, 30f)
    Matrix.multiplyMV(cameraPoint, 0, viewMatrix, 0, floatArrayOf(pose.tx(), pose.ty(), pose.tz(), 1f), 0)
    Matrix.multiplyMV(projected, 0, projection, 0, cameraPoint, 0)
    if (projected[3] > 0.15f) {
      val x = (projected[0] / projected[3] + 1f) / 2f
      val y = (1f - projected[1] / projected[3]) / 2f
      if (x > 0.05f && x < 0.95f && y > 0.04f && y < 0.96f) {
        publish("tracking", true, x, y)
        return
      }
    }
    publish("tracking", true)
  }

  private fun publish(status: String, anchored: Boolean = false, x: Float? = null, y: Float? = null) {
    post {
      if (isAttachedToWindow) {
        val event = mutableMapOf<String, Any>("status" to status, "anchored" to anchored)
        if (x != null && y != null) {
          event["x"] = x.toDouble()
          event["y"] = y.toDouble()
        }
        onTracking(event)
      }
    }
  }
}
