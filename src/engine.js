const $ = (s) => document.getElementById(s)
const c = $('view'),
  gl = c.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true })
if (!gl) throw Error('WebGL 2 is required.')
const norm = (v) => {
  let d = Math.hypot(...v) || 1
  return v.map((x) => x / d)
}
const add = (a, b, m = 1) => a.map((x, i) => x + m * b[i])
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
const axis = (a, i) => a.slice(i * 3, i * 3 + 3)
function basis(cam) {
  const f = norm(add(cam.at, cam.eye, -1)),
    r = norm(cross(f, cam.up || [0, -1, 0]))
  return [...r, ...cross(r, f), ...f]
}
function program(vert, frag, tf) {
  let p = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
    gl.deleteShader(s)
  }
  if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  const u = {}
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    let k = gl.getActiveUniform(p, i).name
    u[k] = gl.getUniformLocation(p, k)
  }
  return { p, u }
}
const view = program(shaders['view.vert'], shaders['view.frag'])
const indices = gl.createBuffer(),
  vao = gl.createVertexArray()
gl.bindVertexArray(vao)
gl.bindBuffer(gl.ARRAY_BUFFER, indices)
gl.enableVertexAttribArray(0)
gl.vertexAttribIPointer(0, 1, gl.UNSIGNED_INT, 0, 0)
gl.vertexAttribDivisor(0, 1)
gl.bindVertexArray(null)
gl.disable(gl.DITHER)
let model
function texture(unit, w, h, arr) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    w === 2048 ? gl.RGBA32UI : gl.R32UI,
    w,
    h,
    0,
    w === 2048 ? gl.RGBA_INTEGER : gl.RED_INTEGER,
    gl.UNSIGNED_INT,
    arr,
  )
  return t
}
function init(m) {
  if (model) {
    gl.deleteTexture(model.geom)
    gl.deleteTexture(model.ink)
  }
  model = m
  m.geom = texture(0, 2048, m.h, m.data)
  m.ink = texture(1, 1024, m.h, m.rgb)
  m.depth = new Float32Array(m.n)
  m.order = new Uint32Array(m.n)
  m.bins = new Uint32Array(131072)
  m.last = []
}
function sort(mat) {
  let { p, n, depth, bins, order, last } = model
  let x = mat[6],
    y = mat[7],
    z = mat[8]
  if (x === last[0] && y === last[1] && z === last[2]) return
  model.last = [x, y, z]
  let lo = Infinity,
    hi = -Infinity
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    let d = (depth[i] = Math.fround(p[j] * x + p[j + 1] * y + p[j + 2] * z))
    if (d < lo) lo = d
    if (d > hi) hi = d
  }
  let s = (bins.length - 1) / (hi - lo || 1)
  bins.fill(0)
  for (let i = 0; i < n; i++) bins[(depth[i] = ((hi - depth[i]) * s) | 0)]++
  let sum = 0
  for (let i = 0; i < bins.length; i++) {
    let a = bins[i]
    bins[i] = sum
    sum += a
  }
  for (let i = 0; i < n; i++) order[bins[depth[i]]++] = i
  gl.bindBuffer(gl.ARRAY_BUFFER, indices)
  gl.bufferData(gl.ARRAY_BUFFER, order, gl.DYNAMIC_DRAW)
}
function draw(cam, { source = false, dots = 0, probe = null, wipe = 0, optics = [0, 0] } = {}) {
  const { width: w, height: h } = c,
    m = basis(cam),
    { p, u } = view
  sort(m)
  gl.bindVertexArray(vao)
  gl.useProgram(p)
  gl.uniform1i(u.geom, 0)
  gl.uniform1i(u.inks, 1)
  gl.uniformMatrix3fv(u.camera, false, m)
  gl.uniform3fv(u.eye, cam.eye)
  gl.uniform2f(u.screen, w, h)
  gl.uniform1f(u.focal, cam.focal)
  gl.uniform1f(u.dots, dots)
  gl.uniform2fv(u.optics, optics)
  gl.uniform1i(u.probe, !!probe)
  gl.viewport(0, 0, w, h)
  if (probe === true) gl.disable(gl.BLEND)
  else if (probe) {
    gl.disable(gl.BLEND)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(...probe, 1, 1)
  } else {
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  const render = (original) => {
    gl.uniform1i(u.source, original)
    setMaps(u, !original && !probe && !dots)
    if (probe) gl.clearColor(0, 0, 0, 0)
    else gl.clearColor(0.051, 0.056, 0.065, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, model.n)
  }
  render(source)
  if (wipe > 0 && !probe) {
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, 0, Math.floor(w * wipe), h)
    render(true)
  }
  gl.disable(gl.SCISSOR_TEST)
  gl.bindVertexArray(null)
  if (probe === true) {
    let ids = new Uint32Array(w * h)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(ids.buffer))
    return ids
  }
  if (probe) {
    let b = new Uint8Array(4)
    gl.readPixels(...probe, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b)
    let i = new Uint32Array(b.buffer)[0] - 1
    return i >= 0 && i < model.n ? i : -1
  }
}
function jpg(q = 0.965) {
  return c.toDataURL('image/jpeg', q).split(',')[1]
}
