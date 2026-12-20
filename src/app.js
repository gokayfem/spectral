const many = (q) => [...document.querySelectorAll(q)]
const dist = (a, b) => Math.hypot(...add(a, b, -1))
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const color = (hex) =>
  hex
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
const option = (i) => ({
  levels: [+(i > 0), +(i > 1), +(i > 2), 1.12],
  fabric: '#137975',
  materials: i === 0 ? [0, 0, 0, 1] : i === 1 ? [3, 2, 1, 1] : [1, 5, 1, 1],
  objects: i === 0 ? [0, 0, 0, 0] : i === 1 ? [0, 1, 0, 1] : [1, 1, i === 3 ? 1 : 0, 1],
  strokes: [],
})
const axes = [
  [0, -1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, -1],
  [1, 0, 0],
  [-1, 0, 0],
]
let state,
  cam,
  home,
  custom = false,
  shot = 0,
  mode = 0,
  split = false,
  divider = 0.5,
  points = false,
  raw = false,
  drag = null,
  ids = null
let past = [],
  future = [],
  pending = false,
  dirty = false,
  timeout,
  slider = null,
  space = false,
  examplePoints
function message(s) {
  $('hint').textContent = s
  $('hint').hidden = false
  clearTimeout(timeout)
  timeout = setTimeout(() => ($('hint').hidden = true), 3200)
}
function refresh() {
  const mask = Number($('mask').value)
  pass({
    levels: state.levels,
    fabric: color(state.fabric),
    mask,
    objects: state.objects,
    materials: [state.materials[0], state.materials[1], state.levels[0], 1],
  })
  if (!mask) for (const stroke of state.strokes) for (const cmd of stroke) pass(cmd)
  dirty = false
}
function paintFrame() {
  if (dirty) refresh()
  draw(cam, { source: raw, dots: +points, wipe: split && !raw ? divider : 0 })
}
function update(full = false) {
  dirty = dirty || full
  if (pending) return
  pending = true
  requestAnimationFrame(() => {
    pending = false
    paintFrame()
  })
}
function resize() {
  if (window.recording) return
  let w = c.clientWidth,
    h = c.clientHeight
  if (w <= 0 || h <= 0) return
  const d = Math.min(2, devicePixelRatio, 2560 / w, 1600 / h)
  c.width = Math.max(1, Math.round(w * d))
  c.height = Math.max(1, Math.round(h * d))
  ids = null
  update()
}
function push(s = state) {
  past.push(s)
  if (past.length > 45) past.shift()
  future = []
}
function loadState(next, remember = true) {
  if (remember) push()
  state = next
  slider = null
  $('mask').value = '0'
  controls()
  update(true)
}
function moveTime(back) {
  const a = back ? past : future,
    b = back ? future : past
  if (!a.length || drag) return
  b.push(state)
  loadState(a.pop(), false)
}
function bindRange(parent, id, name, n, v, unit) {
  $(parent).insertAdjacentHTML(
    'beforeend',
    '<label class="row" for="' +
      id +
      '">' +
      name +
      '<output id="' +
      id +
      'Out"></output></label><input id="' +
      id +
      '" type="range" min="0" max="' +
      n +
      '" value="' +
      v +
      '">',
  )
  const el = $(id)
  el.dataset.unit = unit
  el.oninput = () => {
    $(id + 'Out').value = el.value + unit
  }
  el.oninput()
}
function controls() {
  $('undo').disabled = !past.length
  $('redo').disabled = !future.length
  for (let i = 0; i < 4; i++) {
    let el = $('v' + i)
    el.value = Math.round(100 * state.levels[i])
    $('v' + i + 'Out').value = el.value + '%'
  }
  $('fabric').value = state.fabric
  const [lamp, bowl, power, clear] = state.objects
  $('powerRow').hidden = !lamp
  $('power').value = Math.round(power * 100)
  $('powerOut').value = $('power').value + '%'
  $('tableFinish').value = state.materials[0]
  $('paving').value = state.materials[1]
  for (const [key, on] of Object.entries({
    lamp,
    bowl,
    tray: !clear,
    empty: clear && !lamp && !bowl,
  })) {
    $(key).classList.toggle('on', !!on)
    $(key).setAttribute('aria-pressed', String(!!on))
  }
  $('jump').textContent = mode ? 'Orbit' : '3D brush'
  $('jump').classList.toggle('on', mode !== 0)
  many('[data-color]').forEach((el) =>
    el.classList.toggle('chosen', el.dataset.color === state.fabric),
  )
  many('[data-preset]').forEach((el) => {
    const v = option(+el.dataset.preset)
    el.classList.toggle(
      'on',
      v.levels.every((x, i) => x === state.levels[i]) &&
        (!v.levels[0] || state.fabric === v.fabric) &&
        v.materials.slice(0, 2).every((x, i) => x === state.materials[i]) &&
        v.objects.every((x, i) => x === state.objects[i]) &&
        !state.strokes.length,
    )
  })
  many('[data-shot]').forEach((el) => el.classList.toggle('on', +el.dataset.shot === shot))
  $('divider').hidden = !split || raw
  $('divider').style.left = divider * 100 + '%'
  $('compare').classList.toggle('on', split)
  $('points').classList.toggle('on', points)
  $('orbit').classList.toggle('on', !mode)
  $('brush').hidden = !mode
  $('tint').hidden = mode > 2
  $('shots').hidden = $('layers').hidden = $('credit').hidden = custom
  $('custom').hidden = !custom
  many('[data-mode]').forEach((el) => el.classList.toggle('on', +el.dataset.mode === mode))
  c.classList.toggle('paint', mode !== 0 && !space)
  $('advice').textContent = [
    'Drag to orbit. Shift-drag to pan. Double-click a surface to focus. Hold O to see the original.',
    'Drag on a surface to tint it in 3D. Hold Space to orbit. The brush also reaches nearby splats behind the surface.',
    'Add light around a surface. Repeated strokes build up. Hold Space to orbit.',
    'Lower opacity in the brush volume. Fully erased splats are omitted from exports. Erasing can reveal gaps.',
    'Bring back the original color and opacity. Use Undo for holes with no remaining surface.',
  ][mode]
}
function clearInspect() {
  const restoring = +$('mask').value !== 0
  $('mask').value = '0'
  points = false
  split = false
  raw = false
  controls()
  update(restoring)
}
function selectMode(i) {
  mode = i
  if (i) clearInspect()
  if (
    i &&
    $('brush').getBoundingClientRect().bottom >
      $('stage').parentElement.getBoundingClientRect().bottom
  )
    $('brush').scrollIntoView({ block: 'nearest' })
  controls()
}
function setLook(i) {
  let next = option(i)
  if (i > 0) next.strokes = state.strokes
  loadState(next)
}
function brushRing(e) {
  const r = $('ring'),
    b = c.getBoundingClientRect()
  if (e) {
    r.style.left = e.clientX - b.x + 'px'
    r.style.top = e.clientY - b.y + 'px'
  }
  r.style.width = r.style.height = 2 * Number($('size').value) + 'px'
}
function setup() {
  ;['Upholstery', 'Autumn foliage', 'Dusk', 'Courtyard lights'].forEach((k, i) =>
    bindRange('levelInputs', 'v' + i, k, i === 3 ? 200 : 100, 0, '%'),
  )
  bindRange('powerRow', 'power', 'Table lamp', 100, 0, '%')
  $('power').addEventListener('input', (e) => {
    if (slider !== e.target) {
      push()
      slider = e.target
    }
    state = { ...state, objects: [1, state.objects[1], +e.target.value / 100, 1] }
    $('mask').value = '0'
    controls()
    update(true)
  })
  $('power').onchange = $('power').onblur = () => {
    slider = null
  }
  for (let [i, key] of ['tableFinish', 'paving'].entries())
    $(key).onchange = (e) => {
      const materials = [...state.materials]
      materials[i] = Number(e.target.value)
      loadState({ ...state, materials })
    }
  $('seeTable').onclick = () => chooseView(4)
  $('tray').onclick = () => {
    const materials = state.materials.slice()
    materials[0] = 0
    loadState({ ...state, objects: [0, 0, 0, 0], materials })
  }
  $('empty').onclick = () => loadState({ ...state, objects: [0, 0, 0, 1] })
  $('lamp').onclick = () => {
    let [a, b] = state.objects
    loadState({ ...state, objects: [1 - a, b, a ? 0 : 1, 1] })
  }
  $('bowl').onclick = () => {
    let [a, b, l] = state.objects
    loadState({ ...state, objects: [a, 1 - b, l, 1] })
  }
  $('jump').onclick = () => {
    if (mode) {
      selectMode(0)
      $('layers').parentElement.scrollTop = 0
    } else {
      selectMode(1)
      $('paintBox').scrollIntoView({ block: 'nearest' })
    }
  }
  bindRange('brushInputs', 'size', 'Radius', 200, 50, ' px')
  $('size').min = 3
  $('brushInputs').onchange = (e) => e.target.blur()
  bindRange('brushInputs', 'gain', 'Strength', 100, 95, '%')
  bindRange('brushInputs', 'soft', 'Feather', 100, 46, '%')
  $('size').addEventListener('input', () => brushRing())
  brushRing()
  for (const [hex, label] of [
    ['#137975', 'Jade'],
    ['#c95129', 'Terracotta'],
    ['#395584', 'Indigo'],
    ['#873449', 'Wine'],
    ['#b09267', 'Wheat'],
  ]) {
    const b = document.createElement('button')
    b.dataset.color = hex
    b.title = label
    b.setAttribute('aria-label', label)
    b.style.backgroundColor = hex
    b.onclick = () => loadState({ ...state, fabric: hex, levels: [1, ...state.levels.slice(1)] })
    $('samples').append(b)
  }
  for (let i = 0; i <= 4; i++) {
    const el = $(i === 4 ? 'fabric' : 'v' + i)
    el.addEventListener('input', () => {
      if (slider !== el) {
        push()
        slider = el
      }
      const levels = state.levels.slice()
      if (i === 4) levels[0] = 1
      else levels[i] = Number(el.value) / 100
      if (i === 3 && levels[2] === 0) levels[2] = 1
      state = { ...state, levels, fabric: $('fabric').value }
      $('mask').value = '0'
      controls()
      update(true)
    })
    el.onchange = el.onblur = () => {
      slider = null
    }
  }
  many('[data-preset]').forEach((b) => (b.onclick = () => setLook(+b.dataset.preset)))
  many('[data-shot]').forEach((b) => (b.onclick = () => chooseView(+b.dataset.shot)))
  many('[data-mode]').forEach((b) => (b.onclick = () => selectMode(+b.dataset.mode)))
  $('orbit').onclick = () => selectMode(0)
  $('undo').onclick = () => moveTime(true)
  $('redo').onclick = () => moveTime(false)
  $('clear').onclick = () => {
    setLook(0)
    selectMode(0)
    clearInspect()
  }
  $('compare').onclick = () => {
    split = !split
    if (split) {
      mode = 0
      divider = 0.5
    }
    controls()
    update()
  }
  $('points').onclick = () => {
    points = !points
    if (points) mode = 0
    controls()
    update()
  }
  $('mask').onchange = () => {
    mode = 0
    controls()
    update(true)
  }
  $('fit').onclick = () => chooseView(shot)
  $('axis').onchange = () => {
    home = fitScene(model)
    chooseView(0)
  }
  $('file').onchange = (e) => {
    openFile(e.target.files[0])
    e.target.value = ''
  }
  $('open').onclick = () => $('file').click()
  $('save').onclick = save
  $('snap').onclick = () => {
    paintFrame()
    c.toBlob((b) => download(b, basename() + '.png'))
  }
  $('demo').onclick = async () => {
    if (confirmReplace()) {
      try {
        init(await example())
        begin(false, 'Courtyard')
      } catch (e) {
        message(e.message)
      }
    }
  }
  document.ondragover = (e) => e.preventDefault()
  document.ondrop = (e) => {
    e.preventDefault()
    openFile(e.dataTransfer.files[0])
  }
  window.onkeydown = (e) => {
    let k = e.key.toLowerCase()
    if (e.metaKey || e.ctrlKey) {
      if (k === 'z') {
        e.preventDefault()
        moveTime(!e.shiftKey)
      }
      return
    }
    if (e.repeat || drag || ['INPUT', 'SELECT'].includes(e.target.tagName)) return
    if (k === 'o') {
      raw = true
      controls()
      update()
    }
    if (k === ' ' && (mode || e.target.tagName !== 'BUTTON')) {
      e.preventDefault()
      space = true
      controls()
    }
    if (k === 'escape') selectMode(0)
    if (k === 'p') $('points').click()
    if (k === 'c') $('compare').click()
    if (k === 'f') $('fit').click()
  }
  window.onkeyup = (e) => {
    if (e.key === ' ') {
      space = false
      controls()
    }
    if (e.key.toLowerCase() === 'o') {
      raw = false
      controls()
      update()
    }
  }
  window.onblur = () => {
    raw = space = false
    controls()
    update()
  }
  const bar = $('divider')
  bar.onpointerdown = (e) => {
    bar.setPointerCapture(e.pointerId)
  }
  bar.onpointermove = (e) => {
    if (!bar.hasPointerCapture(e.pointerId)) return
    divider = clamp((e.clientX - c.getBoundingClientRect().x) / c.clientWidth, 0.025, 0.975)
    controls()
    update()
  }
  new ResizeObserver(resize).observe($('stage'))
}
function fitScene(m) {
  const cols = [[], [], []],
    step = Math.max(1, Math.floor(m.n / 16000))
  for (let j = 0; j < m.n; j += step) for (let k = 0; k < 3; k++) cols[k].push(m.p[j * 3 + k])
  cols.forEach((a) => a.sort((a, b) => a - b))
  const bounds = (t) => cols.map((a) => a[Math.floor((a.length - 1) * t)])
  const lo = bounds(0.025),
    hi = bounds(0.975),
    at = tween(lo, hi, 0.5),
    up = axes[$('axis').selectedIndex]
  const dir = up[2] ? [0, -1, 0.12 * up[2]] : [up[0] * 0.12, up[1] * 0.12, -1]
  return { at, up, eye: add(at, norm(dir), Math.max(0.15, dist(lo, hi) * 1.13)), focal: 1.88 }
}
function frontCamera() {
  return { eye: [-4.215, -1.805, -4.25], at: [-1.56, -0.628, -5.57], focal: 1.51 }
}
function chooseView(i) {
  ids = null
  shot = i
  cam = home
    ? structuredClone(home)
    : i === 4
      ? { eye: [-3.65, -1.04, -4.8], at: [-2.29, -0.205, -5.4], focal: 2.54 }
      : i === 0
        ? frontCamera()
        : cameraAt(i, [0.68, 0.54, 0.41, 0.32][i])
  if (c.clientWidth / c.clientHeight < 1.24) cam.focal *= 0.82
  controls()
  update()
}
function begin(local, name) {
  custom = local
  past = []
  future = []
  state = option(custom ? 0 : 2)
  $('hint').hidden = true
  $('layers').parentElement.scrollTop = 0
  slider = null
  raw = points = split = false
  mode = 0
  ids = null
  $('mask').value = '0'
  $('axis').selectedIndex = 0
  $('filename').textContent = name
  $('count').textContent = (model.base || model.n).toLocaleString('en-US') + ' source splats'
  home = custom ? (matchesExample(model) ? frontCamera() : fitScene(model)) : null
  chooseView(0)
  resize()
  dirty = true
  paintFrame()
  $('busy').hidden = true
}
function matchesExample(m) {
  return examplePoints && examplePoints.every((x, i) => m.p[i] === x)
}
function confirmReplace() {
  return (
    (!past.length && !state.strokes.length) ||
    confirm('Replace this scene and its edit history? Export first to keep a copy.')
  )
}
async function openFile(file) {
  if (!file || !confirmReplace()) return
  $('hint').hidden = true
  try {
    if (file.size > 550000000 || !/(\.ply|\.splat)$/i.test(file.name))
      throw Error('Choose a .splat or uncompressed 3DGS .ply file up to 550 MB.')
    const data = await file.arrayBuffer()
    const next = scene(/\.ply$/i.test(file.name) ? ply(data) : data)
    init(next)
    begin(true, file.name)
  } catch (e) {
    message(e.message)
  }
}
function basename() {
  return $('filename').textContent.replace(/\.(splat|ply)$/i, '') + '-edited'
}
function download(b, name) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(b)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function save() {
  if (drag) return
  $('mask').value = '0'
  refresh()
  paintFrame()
  const records = exportScene(!custom)
  if (!records.length) {
    message('No visible splats left. Undo the last edit.')
    return
  }
  const format = $('exportFormat').value
  const baked =
    format === 'ply'
      ? gaussianPly(records, !custom || matchesExample(model))
      : new Blob([records], { type: 'application/octet-stream' })
  download(baked, basename() + '.' + format)
  message('Exported ' + (records.length / 8).toLocaleString() + ' Gaussians')
}
function start() {
  capture()
  examplePoints = model.p.slice(0, 18)
  setup()
  begin(false, 'Courtyard')
}
function hit(e) {
  const b = c.getBoundingClientRect()
  const x = clamp(Math.floor(((e.clientX - b.x) * c.width) / b.width), 0, c.width - 1)
  const y = clamp(Math.floor(((b.bottom - e.clientY) * c.height) / b.height), 0, c.height - 1)
  if (!ids) ids = draw(cam, { probe: true })
  const f = axis(basis(cam), 2),
    samples = []
  for (let j = Math.max(y - 3, 0); j <= Math.min(y + 3, c.height - 1); j++) {
    for (let k = Math.max(x - 3, 0); k <= Math.min(x + 3, c.width - 1); k++) {
      let id = ids[j * c.width + k] - 1
      if (id < 0 || id >= model.n) continue
      let depth = 0
      for (let i = 0; i < 3; i++) depth += f[i] * (model.p[id * 3 + i] - cam.eye[i])
      if (depth > 0) samples.push(depth)
    }
  }
  if (!samples.length) return null
  samples.sort((a, b) => a - b)
  const d = samples[samples.length >> 1],
    m = basis(cam)
  let p = add(cam.eye, f, d)
  p = add(p, axis(m, 0), (d * (2 * x - c.width)) / (cam.focal * c.height))
  p = add(p, axis(m, 1), (d * (2 * y - c.height)) / (cam.focal * c.height))
  return [...p, (2 * d * Number($('size').value)) / (b.height * cam.focal)]
}
function strokeTo(e) {
  if (!drag || drag.action !== 'paint') return
  let head = hit(e)
  if (!head) {
    drag.last = null
    update()
    return
  }
  let tail = drag.last || head
  const span = dist(tail.slice(0, 3), head.slice(0, 3))
  if (drag.last && span < head[3] * 0.125) return
  if (span > head[3] * 2.4) tail = head
  const cmd = {
    mode,
    head,
    tail,
    pigment: color($('pigment').value),
    tool: [Number($('gain').value) / 100, Number($('soft').value) / 100, 0, 0],
  }
  if (!drag.commands.length) {
    push()
    state = { ...state, strokes: [...state.strokes, drag.commands] }
    controls()
  }
  drag.last = head
  drag.commands.push(cmd)
  pass(cmd)
  update()
}
c.oncontextmenu = (e) => e.preventDefault()
c.onpointerdown = (e) => {
  if (drag || !model) return
  c.setPointerCapture(e.pointerId)
  const action =
    e.shiftKey || e.button === 2
      ? 'pan'
      : mode && !space && !raw && e.button === 0
        ? 'paint'
        : 'orbit'
  drag = { id: e.pointerId, action, x: e.clientX, y: e.clientY, commands: [] }
  if (action === 'paint') {
    if (dirty) refresh()
    ids = null
    strokeTo(e)
  }
}
c.onpointermove = (e) => {
  brushRing(e)
  if (!drag || e.pointerId !== drag.id) return
  if (drag.action === 'paint') {
    strokeTo(e)
    return
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  drag.x = e.clientX
  drag.y = e.clientY
  const m = basis(cam),
    len = dist(cam.eye, cam.at),
    r = axis(m, 0),
    u = axis(m, 1)
  if (drag.action === 'pan') {
    const v = add(add([0, 0, 0], r, -dx), u, dy)
    const scale = (2 * len) / (cam.focal * c.clientHeight)
    cam.eye = add(cam.eye, v, scale)
    cam.at = add(cam.at, v, scale)
  } else {
    const up = cam.up || [0, -1, 0],
      dir = axis(m, 2)
    const h = up.reduce((a, v, i) => a + v * dir[i], 0),
      elevation = clamp(Math.asin(clamp(h, -1, 1)) - dy * 0.004, -1.52, 1.52)
    const flat = norm(add(dir, up, -h))
    const yaw = add(
      flat.map((x) => x * Math.cos(0.004 * dx)),
      r,
      Math.sin(0.004 * dx),
    )
    cam.eye = add(add(cam.at, yaw, -len * Math.cos(elevation)), up, -len * Math.sin(elevation))
  }
  ids = null
  update()
}
c.onpointerup =
  c.onpointercancel =
  c.onlostpointercapture =
    (e) => {
      if (!drag || drag.id !== e.pointerId) return
      if (drag.action === 'paint' && !drag.commands.length)
        message('No surface here. Try a more solid area.')
      drag = null
      ids = null
      update()
    }
c.onwheel = (e) => {
  e.preventDefault()
  if (drag) return
  let scale = Math.exp(clamp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.00105), -0.4, 0.4))
  let curr = dist(cam.eye, cam.at)
  cam.eye = add(cam.at, norm(add(cam.eye, cam.at, -1)), clamp(curr * scale, 0.025, 1e5))
  ids = null
  update()
}
c.ondblclick = (e) => {
  if (mode) return
  ids = null
  let pt = hit(e)
  if (pt) cam.at = pt.slice(0, 3)
  ids = null
  update()
}
