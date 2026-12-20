// A vertex invocation per Gaussian. Feedback stays on the GPU until export.
const edit = program(
  shaders['edit.vert'],
  '#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(0.);}',
  ['edited'],
)
const transfer = gl.createBuffer()
let bytes = 0
function pass({
  mode = 0,
  materials = [0, 0, 0, 1],
  objects = [0, 0, 0, 0],
  mask = 0,
  levels = [0, 0, 0, 1],
  fabric = [0.08, 0.49, 0.49],
  pigment = [1, 1, 1],
  head = [0, 0, 0, 0],
  tail = head,
  tool = [1, 0.43, 0, 0],
} = {}) {
  const { u, p } = edit,
    m = model
  gl.bindVertexArray(null)
  gl.useProgram(p)
  if (mode === 0) {
    objectParams = mask ? noMats : objects
    settings = mask ? noMats : materials
    lighting = levels
  }
  gl.uniform3fv(u.bakeEye, cam?.eye || [-3.63, -1.0, -4.82])
  gl.uniform4fv(u.bakeLighting, lighting)
  setMaps(u, true)
  gl.uniform1i(u.n, m.n)
  gl.uniform1i(u.baseCount, m.base || m.n)
  gl.uniform1i(u.geom, 0)
  gl.uniform1i(u.inks, 1)
  gl.uniform1i(u.mode, mode)
  gl.uniform1i(u.mask, mask)
  gl.uniform4fv(u.levels, levels)
  gl.uniform3fv(u.fabric, fabric)
  gl.uniform3fv(u.pigment, pigment)
  gl.uniform4fv(u.head, head)
  gl.uniform4fv(u.tail, tail)
  gl.uniform4fv(u.tool, tool)
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, transfer)
  if (bytes !== m.rgb.byteLength) {
    bytes = m.rgb.byteLength
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, bytes, gl.DYNAMIC_COPY)
  }
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, transfer)
  gl.enable(gl.RASTERIZER_DISCARD)
  gl.beginTransformFeedback(gl.POINTS)
  gl.drawArrays(gl.POINTS, 0, m.rgb.length)
  gl.endTransformFeedback()
  gl.disable(gl.RASTERIZER_DISCARD)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, transfer)
  gl.activeTexture(gl.TEXTURE1)
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, m.h, gl.RED_INTEGER, gl.UNSIGNED_INT, 0)
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
}
function exportScene(bake = false) {
  if (bake) pass({ mode: 5 })
  const { n, rgb, data } = model
  let out = new Uint32Array(n * 8),
    ink = new Uint32Array(rgb.length)
  gl.bindBuffer(gl.COPY_READ_BUFFER, transfer)
  gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, ink)
  gl.bindBuffer(gl.COPY_READ_BUFFER, null)
  let j = 0
  for (let i = 0; i < n; i++) {
    // Preserve transparent input records on an untouched round trip.
    if (ink[i] >>> 24 === 0 && (rgb[i] >>> 24 !== 0 || i >= model.base)) continue
    for (let k = 0; k < 8; k++) out[j * 8 + k] = k === 6 ? ink[i] : data[i * 8 + k]
    j++
  }
  if (bake) refresh()
  return out.subarray(0, j * 8)
}
function preset(e) {
  pass(typeof e === 'object' ? e : { levels: [+(e > 0), +(e > 1), +(e > 2), 1] })
}
