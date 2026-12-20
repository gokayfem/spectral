// The lathe shader generates packed, oriented .splat records with transform feedback.
let objectParams = [0, 0, 0, 0]
const totalProps = 384 * (112 + 132 + 114)
function turn() {
  const lathe = program(
    shaders['lathe.vert'],
    '#version 300 es\nprecision highp float;out vec4 o;void main(){o=vec4(0.);}',
    ['a', 'b'],
  )
  const data = new Uint32Array(8 * totalProps)
  const out = gl.createBuffer()
  gl.bindVertexArray(null)
  gl.useProgram(lathe.p)
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out)
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, data.byteLength, gl.STATIC_READ)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out)
  gl.enable(gl.RASTERIZER_DISCARD)
  gl.beginTransformFeedback(gl.POINTS)
  gl.drawArrays(gl.POINTS, 0, totalProps)
  gl.endTransformFeedback()
  gl.disable(gl.RASTERIZER_DISCARD)
  gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, data)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
  gl.deleteBuffer(out)
  gl.deleteProgram(lathe.p)
  return data
}
// Capture the source courtyard around the table. The cube is static, but
// the direction sampled by each brass and glass Gaussian follows the eye.
const environment = gl.createTexture()
gl.activeTexture(gl.TEXTURE4)
gl.bindTexture(gl.TEXTURE_CUBE_MAP, environment)
gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 10, gl.RGBA8, 512, 512)
let captured = false
function capture() {
  if (captured) return
  const size = [c.width, c.height],
    eye = [-2.34, -0.457, -5.37]
  c.width = c.height = 512
  const dirs = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]
  gl.activeTexture(gl.TEXTURE4)
  for (let i = 0; i < 6; i++) {
    const d = dirs[i],
      up = d[1] ? [0, 0, d[1]] : [0, -1, 0]
    draw({ eye, at: add(eye, d), up, focal: 1 }, { source: true })
    gl.copyTexSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, 0, 0, 0, 0, 512, 512)
  }
  gl.generateMipmap(gl.TEXTURE_CUBE_MAP)
  c.width = size[0]
  c.height = size[1]
  captured = true
}
