// Offline camera paths. The 2D canvas only adds typography and a comparison rule.
const paths = [
  [-4.82, -1.62, -5.16, -1.35, -0.96, -5.21, 1.6],
  [-4.26, -1.48, -4.23, -1.36, -0.88, -5.59, 1.55],
  [-3.61, -1.09, -4.12, -1.47, -0.52, -6.01, 2.02],
  [-3.02, -1.17, -3.61, -1.56, -0.49, -5.97, 2.12],
  [-3.48, -1.01, -5.61, -0.43, -1.39, -4.58, 2.08],
  [-2.75, -1.04, -4.4, -0.34, -1.36, -5.21, 1.97],
  [-4.71, -1.15, -6.71, -1.59, -0.87, -3.38, 1.53],
  [-4.1, -1.18, -6.86, -1.96, -0.94, -3, 1.51],
  [-4.46, -1.56, -4.1, -1.6, -0.77, -5.35, 1.39],
  [-3.34, -1.5, -3.1, -1.76, -0.75, -5.87, 1.56],
]
const take = document.createElement('canvas'),
  ctx = take.getContext('2d', { alpha: false })
function ease(a, b, t) {
  let x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}
function tween(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t)
}
function cameraAt(i, t) {
  const v = tween(paths[i * 2], paths[i * 2 + 1], t * 0.74 + 0.26 * ease(0, 1, t))
  return { eye: v.slice(0, 3), at: v.slice(3, 6), focal: v[6] }
}
const tracking = [
  [-4.41, -1.95, -4.95, -1.47, -0.71, -5.35, 1.55],
  [-4.05, -1.76, -4.05, -1.57, -0.718, -5.77, 1.67],
  [-3.32, -0.85, -4.22, -1.37, -0.41, -5.99, 2.28],
  [-2.96, -1.11, -3.6, -1.48, -0.404, -6.1, 2.24],
  [-3.61, -1.58, -5.26, -2.29, -0.071, -5.38, 2.65],
  [-3.11, -1.63, -4.32, -2.28, -0.055, -5.43, 2.56],
  [-4.5, -1.59, -3.92, -0.3, -1.726, -4.98, 1.79],
  [-3.26, -1.5, -5.61, -0.57, -1.557, -6.51, 1.65],
  [-3.56, -1.16, -4.46, -2.31, -0.21, -5.41, 2.56],
  [-3.78, -0.883, -5.54, -2.31, -0.221, -5.396, 2.67],
  [-4.73, -1.15, -6.83, -1.59, -0.82, -3.69, 1.46],
  [-4.25, -1.21, -6.74, -1.92, -1, -3.33, 1.49],
  [-4.52, -1.65, -4.28, -1.58, -0.705, -5.4, 1.6],
  [-3.55, -1.36, -3.54, -1.7, -0.54, -5.84, 1.76],
]
function film(t) {
  if (take.width !== c.width || take.height !== c.height) {
    take.width = c.width
    take.height = c.height
  }
  const cuts = [0, 3, 7, 13, 17, 23, 28, 34]
  const section = cuts.findIndex((x) => x > t) - 1
  const s = t - cuts[section],
    length = cuts[section + 1] - cuts[section]
  const v = tween(
    tracking[section * 2],
    tracking[section * 2 + 1],
    (0.61 * s) / length + 0.39 * ease(0, length, s),
  )
  const cam = { eye: v.slice(0, 3), at: v.slice(3, 6), focal: v[6] }
  let levels = [1, 1, 0, 1.12],
    mask = 0,
    wipe = 0,
    dots = 0,
    materials = [1, 5, 1, 1]
  let title = '',
    detail = '',
    swatch = null,
    amount = 0,
    alpha = 1
  const jade = [0.075, 0.474, 0.46],
    clay = [0.746, 0.281, 0.135]
  let fabric = jade
  let objects = [0, 0, 0, 0]
  if (section === 0) {
    objects = [1, 1, 0, 1]
    title = 'Gaussian splat editing'
    detail = 'SPECTRAL   /   GLSL'
    wipe = 1 - ease(0.34, 2.21, s)
  }
  if (section === 1) {
    mask = +(s > 0.55 && s < 1.15)
    levels = [ease(1, 1.46, s), 0, 0, 1]
    materials = [0, 0, levels[0], 1]
    fabric = tween(clay, jade, ease(2.2, 2.85, s))
    title = 'Woven linen'
    detail = mask ? '01    /    3D SELECTION' : '01    /    UPHOLSTERY'
    swatch = mask
      ? '#ffcc52'
      : s < 1.17
        ? '#faf8ef'
        : 'rgb(' + fabric.map((x) => Math.round(255 * x)).join(',') + ')'
  }
  if (section === 2) {
    let j = Math.min(2, Math.floor(s / 2))
    levels = [1, 0, 0, 1]
    materials = [
      [3, 2, 1, 1],
      [6, 5, 1, 1],
      [1, 5, 1, 1],
    ][j]
    title = ['Oiled walnut', 'Honey terrazzo', 'Rosso breccia'][j]
    detail = ['02    /    ZELLIGE PAVING', '02    /    SLATE PAVING', '02    /    SLATE PAVING'][j]
  }
  if (section === 3) {
    levels = [1, ease(0.56, 2.52, s), 0, 1]
    title = 'Autumn vines'
    detail = '03    /    FOLIAGE'
    amount = levels[1]
  }
  if (section === 4) {
    if (s < 1.18) {
      materials = [0, 5, 1, 1]
      title = 'Original objects'
    } else if (s < 2) {
      objects = [0, 0, 0, 1]
      title = 'Table cleared'
      materials = [1, 5, 1, 1]
    } else if (s < 3) {
      objects = [0, 1, 0, 1]
      title = 'Celadon bowl'
    } else {
      objects = [1, 1, ease(4.19, 4.83, s), 1]
      title = 'Brass & opal glass'
    }
    levels = [1, 1, ease(3.52, 4.45, s), 1.12]
    detail = '04    /    OBJECT REPLACEMENT'
  }
  if (section === 5) {
    objects = [1, 1, ease(2.02, 2.36, s), 1]
    levels = [1, 1, ease(0.27, 2.2, s), ease(2.32, 3.04, s) * 1.12]
    title = 'Courtyard lighting'
    detail = s < 2.32 ? '05    /    DUSK' : '05    /    LAMPS'
    amount = s < 2.32 ? levels[2] : levels[3] / 1.12
  }
  if (section === 6) {
    objects = [1, 1, 0.6, 1]
    wipe = 1 - ease(0.44, 4.01, s)
    levels = [1, 1, 0.32 * ease(3.12, 5.87, s), 1.12]
  }
  pass({ levels, fabric, mask, materials, objects })
  draw(cam, { dots, wipe })
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(c, 0, 0)
  ctx.save()
  ctx.scale(c.width / 1920, c.height / 1080)
  ctx.globalAlpha = alpha = Math.min(ease(0, 0.26, s), 1 - ease(length - 0.38, length - 0.06, s))
  if (section === 2)
    ctx.globalAlpha = alpha = Math.min(ease(0, 0.16, s % 2), 1 - ease(1.76, 2, s % 2))
  let g = ctx.createLinearGradient(0, 1080, 0, 746)
  g.addColorStop(0, 'rgba(5,9,13,.68)')
  g.addColorStop(1, 'rgba(5,9,13,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 746, 1920, 334)
  ctx.fillStyle = '#fffdf7'
  if (section < 6) {
    ctx.font = '500 22px "Helvetica Neue",Arial,sans-serif'
    ctx.letterSpacing = '3px'
    ctx.fillText(detail, 86, 916)
    ctx.letterSpacing = '-1.15px'
    ctx.font = '500 51px "Helvetica Neue",Arial,sans-serif'
    ctx.fillText(title, 83, 989)
    if (section === 1) {
      ctx.fillStyle = swatch
      ctx.beginPath()
      ctx.arc(94 + ctx.measureText(title).width + 32, 971, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = 'rgba(255,255,255,.85)'
      ctx.stroke()
    }
    if (section === 3 || section === 5) {
      ctx.fillStyle = '#ffffff55'
      ctx.fillRect(1560, 966, 265, 4)
      ctx.fillStyle = '#fff'
      ctx.fillRect(1560, 966, 265 * amount, 4)
      ctx.beginPath()
      ctx.arc(1560 + 265 * amount, 968, 8, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.font = '500 34px "Helvetica Neue",Arial,sans-serif'
    ctx.globalAlpha = alpha * ease(0.12, 0.21, wipe)
    ctx.fillText('Original', 85, 983)
    ctx.globalAlpha = alpha * (1 - ease(0.79, 0.88, wipe))
    ctx.textAlign = 'right'
    ctx.fillText('Edited', 1835, 983)
    ctx.globalAlpha = 0.9 * ease(0, 0.04, wipe) * (1 - ease(0.96, 1, wipe))
    ctx.fillRect(wipe * 1920 - 1.5, 0, 3, 1080)
    ctx.beginPath()
    ctx.arc(1920 * wipe, 540, 9, 0, Math.PI * 2)
    ctx.fill()
  }
  if (t > 31.6) {
    ctx.globalAlpha = ease(31.6, 32.18, t) * 0.88
    ctx.font = '400 21px "Helvetica Neue",Arial,sans-serif'
    ctx.textAlign = 'left'
    ctx.shadowBlur = 8
    ctx.shadowColor = '#111'
    ctx.fillText('Scan by Stéphane Agullo   /   CC BY 4.0', 84, 1020)
  }
  ctx.restore()
  return take.toDataURL('image/jpeg', 0.99).split(',')[1]
}
