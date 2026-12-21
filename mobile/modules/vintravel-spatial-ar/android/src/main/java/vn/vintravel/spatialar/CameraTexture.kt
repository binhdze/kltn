package vn.vintravel.spatialar

import android.opengl.GLES11Ext
import android.opengl.GLES20
import com.google.ar.core.Coordinates2d
import com.google.ar.core.Frame
import java.nio.ByteBuffer
import java.nio.ByteOrder

internal class CameraTexture {
  private val vertices = floats().apply {
    put(floatArrayOf(-1f, -1f, 1f, -1f, -1f, 1f, 1f, 1f))
    rewind()
  }
  private val uv = floats()
  private var program = 0
  private var position = 0
  private var texCoord = 0
  private var sampler = 0
  var id = 0
    private set

  fun initialize() {
    id = 0
    val ids = IntArray(1)
    GLES20.glGenTextures(1, ids, 0)
    val target = GLES11Ext.GL_TEXTURE_EXTERNAL_OES
    GLES20.glBindTexture(target, ids[0])
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
    val vertex = shader(GLES20.GL_VERTEX_SHADER, """
      attribute vec2 position;
      attribute vec2 texCoord;
      varying vec2 uv;
      void main() { gl_Position = vec4(position, 0.0, 1.0); uv = texCoord; }
    """.trimIndent())
    val fragment = shader(GLES20.GL_FRAGMENT_SHADER, """
      #extension GL_OES_EGL_image_external : require
      precision mediump float;
      uniform samplerExternalOES camera;
      varying vec2 uv;
      void main() { gl_FragColor = texture2D(camera, uv); }
    """.trimIndent())
    program = GLES20.glCreateProgram()
    GLES20.glAttachShader(program, vertex)
    GLES20.glAttachShader(program, fragment)
    GLES20.glLinkProgram(program)
    GLES20.glDeleteShader(vertex)
    GLES20.glDeleteShader(fragment)
    val linked = IntArray(1)
    GLES20.glGetProgramiv(program, GLES20.GL_LINK_STATUS, linked, 0)
    check(linked[0] == GLES20.GL_TRUE) { "Could not link the AR camera shaders" }
    position = GLES20.glGetAttribLocation(program, "position")
    texCoord = GLES20.glGetAttribLocation(program, "texCoord")
    sampler = GLES20.glGetUniformLocation(program, "camera")
    id = ids[0]
  }

  fun draw(frame: Frame) {
    vertices.rewind()
    uv.rewind()
    frame.transformCoordinates2d(Coordinates2d.OPENGL_NORMALIZED_DEVICE_COORDINATES, vertices, Coordinates2d.TEXTURE_NORMALIZED, uv)
    vertices.rewind()
    uv.rewind()
    GLES20.glUseProgram(program)
    GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
    GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, id)
    GLES20.glUniform1i(sampler, 0)
    GLES20.glEnableVertexAttribArray(position)
    GLES20.glEnableVertexAttribArray(texCoord)
    GLES20.glVertexAttribPointer(position, 2, GLES20.GL_FLOAT, false, 0, vertices)
    GLES20.glVertexAttribPointer(texCoord, 2, GLES20.GL_FLOAT, false, 0, uv)
    GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
    GLES20.glDisableVertexAttribArray(position)
    GLES20.glDisableVertexAttribArray(texCoord)
  }

  private fun shader(type: Int, source: String): Int {
    val shader = GLES20.glCreateShader(type)
    GLES20.glShaderSource(shader, source)
    GLES20.glCompileShader(shader)
    val compiled = IntArray(1)
    GLES20.glGetShaderiv(shader, GLES20.GL_COMPILE_STATUS, compiled, 0)
    check(compiled[0] == GLES20.GL_TRUE) { "Could not compile the AR camera shader" }
    return shader
  }

  private fun floats() = ByteBuffer.allocateDirect(8 * Float.SIZE_BYTES).order(ByteOrder.nativeOrder()).asFloatBuffer()
}
