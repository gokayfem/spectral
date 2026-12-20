let settings = [0, 0, 0, 1],
  lighting = [0, 0, 0, 1]
const noMats = [0, 0, 0, 0]
async function loadMaps() {
  // Array layers use the original 2048px material grids. RG stores tangent normal XY, B stores roughness.
  for (let unit = 2; unit <= 3; unit++) {
    const target = gl.TEXTURE_2D_ARRAY
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(target, gl.createTexture())
    gl.texStorage3D(target, 12, gl.RGBA8, 2048, 2048, 8)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const ext = gl.getExtension('EXT_texture_filter_anisotropic')
    if (ext)
      gl.texParameterf(
        target,
        ext.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT), 8),
      )
    for (let k = 0; k < 8; k++) {
      const encoded = atob(mapData[k * 2 + unit - 2]),
        buf = new Uint8Array(encoded.length)
      for (let i = 0; i < encoded.length; i++) buf[i] = encoded.charCodeAt(i)
      const bitmap = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' }), {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
      })
      gl.texSubImage3D(target, 0, 0, 0, k, 2048, 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
      bitmap.close()
    }
    gl.generateMipmap(target)
    if (gl.getError() !== gl.NO_ERROR)
      throw Error('Could not allocate the 2K texture set on this GPU.')
  }
}
function setMaps(u, active) {
  gl.uniform1i(u.albedoMap, 2)
  if (u.propStart != null) gl.uniform1i(u.propStart, model.propStart || model.n)
  if (u.courtyard != null) gl.uniform1i(u.courtyard, 4)
  if (u.exhibit != null) gl.uniform4fv(u.exhibit, active ? objectParams : noMats)
  if (u.normalMap) gl.uniform1i(u.normalMap, 3)
  gl.uniform4fv(u.surfaces, active ? settings : noMats)
  if (u.daylight) gl.uniform4fv(u.daylight, lighting)
}
