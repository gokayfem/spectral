let lensTarget
function lens(cam, optics, wipe, t) {
  const w = c.width,
    h = c.height
  if (!lensTarget || lensTarget.w !== w || lensTarget.h !== h) {
    const fbo = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    const targets = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]
    const maps = targets.map((attach, i) => {
      gl.activeTexture(gl.TEXTURE5 + i)
      const tex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA8, w, h)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attach, gl.TEXTURE_2D, tex, 0)
      return tex
    })
    gl.drawBuffers(targets)
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Film framebuffer failed')
    const post = program(
      '#version 300 es\nvoid main(){vec2 a=vec2(float(gl_VertexID&1),float(gl_VertexID>>1));gl_Position=vec4(a*4.-1.,0.,1.);}',
      shaders['finishFilm.frag'],
    )
    lensTarget = { w, h, fbo, maps, post }
  }
  const {
    fbo,
    maps,
    post: { u, p },
  } = lensTarget
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  draw(cam, { wipe, optics })
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.disable(gl.BLEND)
  gl.useProgram(p)
  for (let i = 0; i < 2; i++) {
    gl.activeTexture(gl.TEXTURE5 + i)
    gl.bindTexture(gl.TEXTURE_2D, maps[i])
    gl.generateMipmap(gl.TEXTURE_2D)
  }
  gl.uniform1i(u.colorTex, 5)
  gl.uniform1i(u.cocTex, 6)
  gl.uniform2f(u.dim, w, h)
  gl.uniform1f(u.seed, t)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}
const moves = [
  [
    [-3.62, -1.27, -4.61, -2.282, -0.156, -5.37, 2.635],
    [-3.763, -0.846, -5.49, -2.314, -0.22, -5.384, 2.53],
  ],
  [
    [-3.595, -1.81, -5.5, -2.0, -0.233, -5.51, 1.86],
    [-3.21, -1.68, -3.884, -1.91, -0.216, -5.686, 2.17],
  ],
  [
    [-4.17, -1.77, -3.72, -0.32, -1.66, -4.66, 1.55],
    [-3.06, -1.365, -5.46, -0.612, -1.469, -6.71, 1.67],
  ],
  [
    [-4.83, -1.13, -6.84, -1.55, -0.841, -3.366, 1.56],
    [-4.41, -1.323, -6.15, -1.597, -0.84, -4.142, 1.43],
  ],
  [
    [-4.62, -1.76, -4.46, -1.49, -0.72, -5.13, 1.556],
    [-3.35, -1.32, -3.42, -1.68, -0.591, -5.927, 1.73],
  ],
  [
    [-3.856, -0.892, -5.93, -2.36, -0.202, -4.99, 2.755],
    [-3.812, -0.91, -5.476, -2.348, -0.23, -4.951, 2.85],
  ],
]
function release(t) {
  if (t < 1.5) return cover(t)
  t -= 1.5
  const cuts = [0, 4.5, 9, 13, 17, 21, 24]
  const k = cuts.findIndex((end) => end > t) - 1,
    s = t - cuts[k],
    l = cuts[k + 1] - cuts[k],
    phase = s / l
  const v = tween(...moves[k], phase * 0.74 + 0.26 * ease(0, 1, phase))
  const cam = { eye: v.slice(0, 3), at: v.slice(3, 6), focal: v[6] }
  let levels = [1, 1, 0, 1.12],
    materials = [1, 5, 1, 1],
    objects = [1, 1, 0, 1],
    fabric = [0.075, 0.475, 0.46],
    wipe = 0,
    aperture = 0.77
  if (k === 0) {
    if (s < 1) {
      objects = [0, 0, 0, 0]
      materials = [0, 0, 1, 1]
    } else if (s < 1.5) objects = [0, 0, 0, 1]
    else if (s < 2) objects = [0, 1, 0, 1]
    levels[2] = ease(2.53, 3.42, s)
    objects[2] = ease(3.06, 3.55, s)
    aperture = 1.89
  } else if (k === 1) {
    const m = Math.floor(s / 1.5)
    levels[1] = 0
    materials = [
      [3, 2, 1, 1],
      [6, 5, 1, 1],
      [1, 5, 1, 1],
    ][m]
    fabric = [
      [0.665, 0.273, 0.12],
      [0.174, 0.286, 0.488],
      [0.075, 0.475, 0.46],
    ][m]
    aperture = 1.02
  } else if (k === 2) {
    levels[1] = ease(0.6, 2.47, s)
    aperture = 0.25
  } else if (k === 3) {
    levels[2] = ease(0.24, 1.89, s)
    levels[3] = 1.12 * ease(2.07, 2.7, s)
    objects[2] = ease(1.68, 2.25, s)
    aperture = 0.27
  } else if (k === 4) {
    wipe = 1 - ease(0.31, 3.14, s)
    aperture = 0.23
  } else {
    levels[2] = 0.91
    objects[2] = 1
    aperture = 2.41
  }
  pass({ levels, materials, objects, fabric })
  let focus = dist(cam.eye, cam.at)
  if (k === 5 || k === 1 || k === 0) {
    focus = add([-2.34, -0.238, -5.401], cam.eye, -1).reduce(
      (r, x, i) => r + x * basis(cam)[6 + i],
      0,
    )
  }
  lens(cam, [focus, aperture], wipe, t)
  if (take.width !== c.width || take.height !== c.height) {
    take.width = c.width
    take.height = c.height
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(c, 0, 0)
  ctx.save()
  ctx.scale(c.width / 1920, c.height / 1080)
  let opacity = Math.min(ease(0, 0.21, s), 1 - ease(l - 0.36, l - 0.08, s))
  if (k < 5) {
    const g = ctx.createLinearGradient(0, 1080, 0, 809)
    g.addColorStop(0, 'rgba(5,8,12,.54)')
    g.addColorStop(1, 'rgba(5,8,12,0)')
    ctx.globalAlpha = opacity
    ctx.fillStyle = g
    ctx.fillRect(0, 808, 1920, 272)
    ctx.fillStyle = '#fffefa'
    if (k < 4) {
      ctx.font = '500 21px "Helvetica Neue",Arial,sans-serif'
      ctx.letterSpacing = '2.5px'
      ctx.fillText('0' + (k + 1), 82, 986)
      ctx.fillStyle = '#ffdaa3'
      ctx.fillRect(136, 978, 62, 2)
      ctx.fillStyle = '#fffefa'
      ctx.letterSpacing = '-.6px'
      ctx.font = '500 36px "Helvetica Neue",Arial,sans-serif'
      ctx.fillText(['Object replacement', 'Surface materials', 'Foliage', 'Lighting'][k], 224, 990)
    } else {
      ctx.font = '500 34px "Helvetica Neue",Arial,sans-serif'
      ctx.globalAlpha = opacity * ease(0.11, 0.215, wipe)
      ctx.fillText('Original', 82, 990)
      ctx.globalAlpha = opacity * (1 - ease(0.796, 0.89, wipe))
      ctx.textAlign = 'right'
      ctx.fillText('Edited', 1838, 990)
      ctx.globalAlpha = 0.94 * ease(0.015, 0.06, wipe) * (1 - ease(0.947, 0.988, wipe))
      ctx.fillRect(wipe * 1920 - 1, 0, 2, 1080)
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 1190, 0)
    g.addColorStop(0, 'rgba(7,9,12,.76)')
    g.addColorStop(1, 'rgba(7,9,12,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 1190, 1080)
    ctx.globalAlpha = ease(0.05, 0.485, s)
    ctx.save()
    ctx.translate(185, 516)
    ctx.rotate(0.56)
    ctx.strokeStyle = '#ffdaa3'
    ctx.lineWidth = 4.4
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath()
      ctx.ellipse(i * 21, 0, 15, 47 - Math.abs(i) * 9, 0, 0, 7)
      ctx.stroke()
    }
    ctx.restore()
    ctx.fillStyle = '#fffefa'
    ctx.letterSpacing = '-4.5px'
    ctx.font = '500 114px "Helvetica Neue",Arial,sans-serif'
    ctx.fillText('Spectral', 255, 552)
    ctx.letterSpacing = '-.3px'
    ctx.font = '400 36px "Helvetica Neue",Arial,sans-serif'
    ctx.fillText('Gaussian splat editing in GLSL', 141, 646)
    ctx.font = '400 20px "Helvetica Neue",Arial,sans-serif'
    ctx.fillStyle = '#e2dfd8'
    ctx.fillText('Scan by Stéphane Agullo   /   CC BY 4.0', 141, 991)
  }
  ctx.restore()
  return take.toDataURL('image/jpeg', 0.986).split(',')[1]
}
// A full-brightness filmed cover, including the first frame.
function cover(s) {
  const v = tween(
    [-3.472, -0.964, -4.739, -2.262, -0.304, -5.156, 2.06],
    [-3.402, -0.942, -4.946, -2.24, -0.32, -5.163, 2.04],
    s / 1.5,
  )
  const cam = { eye: v.slice(0, 3), at: v.slice(3, 6), focal: v[6] }
  pass({
    levels: [1, 1, 0.11, 1.1],
    materials: [1, 5, 1, 1],
    objects: [1, 1, 0.49, 1],
    fabric: [0.075, 0.47, 0.465],
  })
  lens(cam, [dist(cam.eye, [-2.36, -0.21, -5.33]), 1.02], 0, s)
  if (take.width !== c.width || take.height !== c.height) {
    take.width = c.width
    take.height = c.height
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(c, 0, 0)
  ctx.save()
  ctx.scale(c.width / 1920, c.height / 1080)
  let g = ctx.createLinearGradient(0, 1080, 0, 663)
  g.addColorStop(0, 'rgba(11,10,10,.63)')
  g.addColorStop(1, 'rgba(11,10,10,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 660, 1920, 420)
  ctx.letterSpacing = '-2.7px'
  ctx.font = '500 86px "Helvetica Neue",Arial,sans-serif'
  ctx.fillStyle = '#fffcf4'
  ctx.fillText('Spectral', 86, 928)
  ctx.font = '400 34px "Helvetica Neue",Arial,sans-serif'
  ctx.letterSpacing = '-.3px'
  ctx.fillText('Gaussian splat editing', 90, 990)
  ctx.restore()
  return take.toDataURL('image/jpeg', 0.99).split(',')[1]
}
