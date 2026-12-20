function ply(buf) {
  const txt = new TextDecoder().decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 65536)))
  const head = txt.match(/^ply\r?\nformat binary_little_endian 1\.0\r?\n[\s\S]*?end_header\r?\n/)
  if (!head) throw Error('Use a binary little-endian 3DGS PLY or a .splat file.')
  const offset = new TextEncoder().encode(head[0]).length,
    e = head[0].split(/\r?\nelement /)[1]
  if (!e?.startsWith('vertex ')) throw Error('Expected uncompressed PLY vertices.')
  const n = Number(e.split(/\s+/)[1]),
    fields = e.split(/\r?\n/).filter((s) => s.startsWith('property '))
  if (!fields.every((f) => /^property (float|float32) /.test(f)))
    throw Error('Expected float properties in binary PLY.')
  const keys =
    'x y z scale_0 scale_1 scale_2 f_dc_0 f_dc_1 f_dc_2 opacity rot_0 rot_1 rot_2 rot_3'.split(' ')
  const off = keys.map((k) => 4 * fields.findIndex((s) => s.trim().endsWith(' ' + k)))
  if (
    off.includes(-4) ||
    !Number.isInteger(n) ||
    n <= 0 ||
    n > MAX ||
    n * fields.length * 4 + offset > buf.byteLength
  )
    throw Error('Expected a Gaussian PLY with at most ' + MAX + ' vertices.')
  const src = new DataView(buf),
    out = new ArrayBuffer(n * 32),
    f = new Float32Array(out),
    b = new Uint8ClampedArray(out)
  for (let i = 0, j = offset; i < n; i++, j += fields.length * 4) {
    for (let k = 0; k < 3; k++) {
      f[8 * i + k] = src.getFloat32(j + off[k], true)
      f[8 * i + 3 + k] = Math.exp(src.getFloat32(j + off[k + 3], true))
      b[32 * i + 24 + k] = 255 * (0.5 + 0.28209479177 * src.getFloat32(j + off[k + 6], true))
    }
    b[32 * i + 27] = 255 / (1 + Math.exp(-src.getFloat32(j + off[9], true)))
    let l = 0
    for (let k = 10; k < 14; k++) l += src.getFloat32(j + off[k], true) ** 2
    l = Math.sqrt(l) || 1
    for (let k = 0; k < 4; k++)
      b[32 * i + 28 + k] = 128 + (128 * src.getFloat32(j + off[k + 10], true)) / l
  }
  return out
}
const MAX = 2097152
function scene(buf) {
  const n = buf.byteLength / 32
  if (!Number.isInteger(n) || !n || n > MAX)
    throw Error('Expected 1 to ' + MAX + ' Gaussians in 32-byte .splat records.')
  const h = Math.ceil(n / 1024),
    data = new Uint32Array(h * 8192),
    rgb = new Uint32Array(h * 1024),
    p = new Float32Array(n * 3)
  data.set(new Uint32Array(buf))
  const f = new Float32Array(data.buffer)
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      let x = f[8 * i + k],
        s = f[8 * i + 3 + k]
      if (!isFinite(x) || !isFinite(s) || s < 0 || Math.abs(x) > 1e10 || s > 1e10)
        throw Error('Invalid splat position or scale.')
      p[3 * i + k] = x
    }
    if (data[i * 8 + 7] === 0x80808080) data[i * 8 + 7] = 0x808080ff
    rgb[i] = data[8 * i + 6]
  }
  return { n, h, data, rgb, p }
}

// Fine, tangent-aligned Gaussian supports fill two planes under transparent props.
// Transparent until enabled by the finish shader. Original mode always bypasses them.
function withSupports(buf) {
  const base = buf.byteLength / 32,
    side = 288,
    paper = 64
  const out = new ArrayBuffer(buf.byteLength + (side * side + paper * 88 + totalProps) * 32)
  new Uint8Array(out).set(new Uint8Array(buf))
  const f = new Float32Array(out),
    b = new Uint32Array(out)
  let i = base
  function sample(x, y, z, d, c) {
    f.set([x, y, z, d, 0.00038, d], i * 8)
    b[i * 8 + 6] = c
    b[i * 8 + 7] = 0x808080ff
    i++
  }
  for (let j = 0; j < side; j++)
    for (let k = 0; k < side; k++) {
      let u = ((j + 0.5) / side - 0.5) * 0.834,
        v = ((k + 0.5) / side - 0.5) * 0.834
      sample(-2.303 + u, -0.039, -5.391 + v, 0.00261, 0x9eafc2)
    }
  for (let j = 0; j < paper; j++)
    for (let k = 0; k < 88; k++) {
      let u = ((j + 0.5) / paper - 0.5) * 0.196,
        v = ((k + 0.5) / 88 - 0.5) * 0.272
      sample(
        -0.962 + 0.963 * u + 0.269 * v,
        -0.202,
        -5.278 - 0.269 * u + 0.963 * v,
        0.00273,
        0xeef4fa,
      )
    }
  b.set(turn(), i * 8)
  let m = scene(out)
  m.propStart = i
  m.base = base
  return m
}

// Binary 3DGS PLY, with degree-zero spherical harmonics. Color is baked
// in display space, as in the RGB values in the input .splat records.
function gaussianPly(records, credited = false) {
  const n = records.length / 8,
    bytes = new Uint8Array(records.buffer, records.byteOffset, records.byteLength)
  const f = new Float32Array(records.buffer, records.byteOffset, records.length)
  const fields =
    'x y z nx ny nz f_dc_0 f_dc_1 f_dc_2 opacity scale_0 scale_1 scale_2 rot_0 rot_1 rot_2 rot_3'.split(
      ' ',
    )
  const lines = [
    'ply',
    'format binary_little_endian 1.0',
    'comment Spectral - Gaussian splats, RGB baked into SH degree 0',
  ]
  if (credited)
    lines.push(
      'comment Adapted from SA3D_R&D_XP47 by Stephane Agullo under CC BY 4.0',
      'comment https://superspl.at/view?id=cdcec084 https://creativecommons.org/licenses/by/4.0/',
    )
  lines.push('element vertex ' + n, ...fields.map((x) => 'property float ' + x), 'end_header', '')
  const chunks = [lines.join('\n')]
  for (let i = 0; i < n; i += 32768) {
    const m = Math.min(n - i, 32768),
      out = new Float32Array(m * fields.length)
    for (let j = 0; j < m; j++) {
      const k = (i + j) * 8,
        p = k * 4 + 24,
        base = j * fields.length
      for (let c = 0; c < 3; c++) {
        out[base + c] = f[k + c]
        out[base + 6 + c] = (bytes[p + c] / 255 - 0.5) / 0.28209479177387814
        out[base + 10 + c] = Math.log(Math.max(1e-16, f[k + 3 + c]))
      }
      const alpha = Math.min(1 - 1e-7, Math.max(1e-7, bytes[p + 3] / 255))
      out[base + 9] = Math.log(alpha / (1 - alpha))
      const w = bytes[p + 4] - 128,
        x = bytes[p + 5] - 128,
        y = bytes[p + 6] - 128,
        z = bytes[p + 7] - 128
      const length = Math.sqrt(w * w + x * x + y * y + z * z)
      out[base + 13] = length ? w / length : 1
      out[base + 14] = length ? x / length : 0
      out[base + 15] = length ? y / length : 0
      out[base + 16] = length ? z / length : 0
    }
    chunks.push(out)
  }
  return new Blob(chunks, { type: 'application/octet-stream' })
}
