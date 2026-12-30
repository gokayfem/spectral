# Spectral

[![Spectral release film](verification/Poster.jpg)](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Spectral-Release.mp4)

[Release film](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Spectral-Release.mp4) · [4K master](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Spectral-Release-4K.mp4) · [Download the offline editor](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Spectral.html) · [All downloads](https://github.com/gokayfem/spectral/releases/tag/v1.0.0)

Replace a scanned tray and glassware with a turned brass lamp and fluted celadon bowl. Change the upholstery, paving and tabletop while moving the camera. Switch the courtyard from daylight to evening, then export 885,516 editable Gaussians.

| Scene | Gaussian PLY | SPLAT | SPZ |
| --- | --- | --- | --- |
| Autumn | [PLY](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Autumn.ply) | [SPLAT](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Autumn.splat) | [SPZ](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Autumn.spz) |
| Evening | [PLY](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Evening.ply) | [SPLAT](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Evening.splat) | [SPZ](https://github.com/gokayfem/spectral/releases/download/v1.0.0/Courtyard-Evening.spz) |

Spectral runs locally in WebGL 2. Open **Spectral.html** in desktop Chrome to use the built version. The scene, texture maps and GLSL are embedded in the file. No local server, account or hosted inference is needed.

## Try the scene

1. Choose **Table** at the bottom of the viewer. **Scan** restores the original tray and glassware. **Clear** removes the props. **Lamp** and **Bowl** independently add or remove two new objects. Adjust **Table lamp** for the light in the shade and on the tabletop.
2. Try **Oiled walnut**, **Honey terrazzo** or **Rosso breccia**. Switch paving between **Lagoon zellige** and **Slate**. The material maps stay anchored as you orbit.
3. Choose **Garden** and move **Autumn foliage**. Check the far right edge where the hanging vines meet the wall. The foreground palm belongs to a separate pot. Use **Inspect selection** to see the region in yellow.
4. For a finished combination, choose **Autumn** or **Evening**. Click **Compare** and drag the divider, or hold **O** to see the original.
5. Click **3D brush** to paint, add light, erase or restore the original in a world-space volume. The brush reaches into a sphere behind the picked point. Shrink it near fine boundaries. Undo restores fully erased regions when no pickable surface remains.

Drag to orbit, Shift-drag or right-drag to pan, scroll to dolly and double-click to focus. Use **F** to recenter, **P** for point inspection, **C** to compare, and Command/Ctrl-Z or Shift-Command/Ctrl-Z for undo/redo. **Snapshot** saves the viewport as a PNG.

[Compare the vine wall before and after editing](verification/Wall-detail.jpg)

## Other captures and export

Open or drop a 32-byte-record .splat file or a standard uncompressed binary little-endian Gaussian PLY with float32 properties. Choose the up axis for your scan. The editor accepts up to 2,097,152 Gaussians, subject to GPU memory. The brush, camera and comparison controls work on imported scenes. The calibrated furniture selections, light locations and replacement-object coordinates belong to the included capture.

Choose **.ply** or **.splat** in the header, then select **Export**. The default binary Gaussian PLY stores positions, zero normal placeholders, degree-zero spherical harmonic RGB, logit opacity, natural log scales and normalized scalar-first quaternions. The 32-byte .splat alternative stores XYZ and three scales as float32, RGBA as bytes, then WXYZ quaternion bytes. Both formats carry one baked color per Gaussian. View-dependent lighting, the shader maps, command history, live control values and higher-order spherical harmonics are absent. The brass and glaze are sampled from the current view when exporting. Reopen the HTML for moving reflections and full surface detail. Export before closing to keep a flattened copy of your changes.

## Build and test

Use a recent Node.js, npm and Chrome. The included SOG and 2048-pixel map pairs are sufficient for a complete build. Tested with Node 26, Chrome on macOS, Python 3, NumPy, SciPy and FFmpeg 9 with libx264 and AAC.

```sh
npm ci --ignore-scripts
npm run build
npm test
npm run proofs
python3 tools/verify.py
```

The browser tests compare source records, object counts, undo/redo, set changes, brush strokes and reimported color checksums. The proof script renders an isolated foliage edit. It samples a 96 × 442 pixel strip at the right end of the trellis and two control regions on the stone and palm. It writes the measured pixel counts to qa/edge-check.json. These are checks of particular regions in one camera view. They are not a general segmentation accuracy measure.

After npm test, the output folder contains both the Autumn and Evening PLY and .splat files. Run the following optional commands to produce smaller SPZ files for supported viewers. SPZ quantizes the attributes and needs a compatible external viewer.

```sh
npx --no-install splat-transform -w output/Courtyard-Autumn.ply output/Courtyard-Autumn.spz
npx --no-install splat-transform -w output/Courtyard-Evening.ply output/Courtyard-Evening.spz
```

To render the two cuts, allow several GB for the frame intermediates. Use a Python environment with the packages listed in requirements.txt. The music files are synthesized locally.

```sh
python3 -m pip install -r requirements.txt
npm run release
npm run film
```

The release command creates a 25.5-second 3840 × 2160 film at 24 fps and a 1080p copy. Frame zero is an illuminated view of the lamp and bowl. The encoding script attaches a still from that frame and saves the original 4K JPEG. The film command generates a longer 34-second walkthrough and a 6-second object replacement excerpt.

## Implementation

- **src/view.vert, view.frag, splat.glsl and engine.js** project each rotated covariance to a screen-space ellipse, evaluate its Gaussian weight and alpha-composite instances in depth order. JavaScript manages the camera and depth bins.
- **src/selection.glsl** uses fitted volumes, depth, foliage colors and the measured edge of the wall. **src/edit.vert** writes edited attributes through WebGL transform feedback. Picking uses visible splat IDs, median neighborhood depth and calibrated brush radii.
- **src/lathe.vert, profiles.glsl and objects.glsl** generate 137,472 oriented Gaussians on parametric profiles. A six-face capture of the courtyard supplies the reflection lookup. The light falloff, shadows, table reflections and dusk response are artistic approximations. They do not recover the original lighting solution.
- **src/io.js** creates transparent support splats for the table plane and the book beneath the glasses. These become active for the corresponding edits. This repair hides cloudy transparent props. It cannot recover unseen original details.
- **src/layers.glsl and finish.glsl** anchor color, normal and roughness maps to world surfaces and sample them with explicit derivatives. The normal and roughness channels share a second RGB texture. The tabletop is planar, the floor grid is measured, and the textiles use local planar projections.
- **src/release.js and finishFilm.frag** render the release camera moves with a second render target for defocus. Canvas 2D adds captions and titles. **src/film.js** contains the explanatory cut.
- **tools/maps.cjs** optionally repacks the eight original Caldera directories with the Sharp library. It is unnecessary for a normal build.

## Credits

The editor and render code use the [MIT license](LICENSE). The included scene has separate attribution terms.

The courtyard is adapted from [SA3D_R&D_XP47 by Stéphane Agullo](https://superspl.at/view?id=cdcec084) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), distributed in the [PlayCanvas examples](https://github.com/playcanvas/engine/tree/02f355152a79ec95c50d1f9e6c80790df963746d/examples/assets/splats). Changes include cropping the view, format conversion, material and color edits, replacement props, repaired surface detail, camera animation and relighting. Keep the source attribution when sharing adaptations.

The included [Caldera](https://github.com/gokayfem/caldera) texture data and [Shader Skills](https://github.com/gokayfem/shader-skills) GLSL functions are by gokayfem. Their MIT notices are bundled under assets and src. The renderer uses the splat and color functions from revision 6b5b79a of Shader Skills. The texture inputs are authored reconstructions. The lamp and bowl are original procedural geometry for this scene.

## Citation

If you use this repository in your work, please cite it using the BibTeX below or the [citation metadata](CITATION.cff). Please also cite any third-party work you use.

Repository maintained by [Gökay Aydoğan](https://www.researchgate.net/profile/Goekay-Aydogan-2) at [fal.ai](https://fal.ai) ([ORCID](https://orcid.org/0000-0002-2343-9433) · [gokay@fal.ai](mailto:gokay@fal.ai)).

<details>
<summary>📚 <i>BibTeX</i></summary>

```bibtex
@misc{aydogan2026spectral,
  author       = {Gökay Aydoğan},
  title        = {{Spectral}},
  year         = {2026},
  howpublished = {\url{https://github.com/gokayfem/spectral}},
  note         = {GitHub repository, fal.ai},
  url          = {https://github.com/gokayfem/spectral}
}
```

</details>
