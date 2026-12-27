# Depth-effect assets (prototype, `?parallax=1`)

Builds the small assets the opt-in depth effect uses
(`src/frontend/public/parallax/parallax.js`, switch in `BaseLayout.astro`,
test page `/parallax-lab/`). The original image files are never modified.

Everything runs locally on CPU with `uv` (inline dependencies, no GPU, no paid API).

```bash
W=/tmp/parallax-work            # scratch: depth maps, mattes, simulations
# 1. depth map + two mattes per picture (downloads ~100 MB + 170 MB + 215 MB of weights once)
uv run src/scripts/parallax/analyse.py $W \
  src/frontend/public/images/marie/works/un-meeting.jpg \
  src/frontend/public/images/marie/self-portrait.jpg \
  src/frontend/public/images/marie/works/autoportrait-a-la-palette.jpg \
  photo-marie=content/_raw/images/og-candidates/photo-marie-wikimedia.jpg
# 2. LaMa weights for the patch ring (optional; without --lama OpenCV Telea is used)
curl -L -o $W/big-lama.pt https://github.com/enesmsahin/simple-lama-inpainting/releases/download/v0.1.0/big-lama.pt
# 3. per picture: fg.webp, patch.webp, depth.webp, metrics.json (+ --sim: simulated frames)
for s in un-meeting self-portrait autoportrait-a-la-palette photo-marie; do
  uv run src/scripts/parallax/build_layers.py src/scripts/parallax/config.json $s $W $W/out --lama $W/big-lama.pt --sim
  cp $W/out/$s/{fg,patch,depth}.webp src/frontend/public/images/parallax/$s/
done
```

Then list the picture in `src/frontend/public/parallax/manifest.json`
(key = the pathname of the `<img>` as the page requests it).

## What the files are

| file | method | content | machine-made? |
|---|---|---|---|
| `depth.webp` | warp | 384 px greyscale depth map (Depth Anything V2 Small), blurred, faded to mid-grey at the frame | never shown; steers how far original pixels are displaced |
| `fg.webp` | layers | the foreground, original pixels, with a matte as alpha | pixels original (re-encoded WebP); only the alpha is model output |
| `patch.webp` | layers | a ring just inside the foreground's outline, filled by LaMa | **yes** — the only invented pixels; visible only where the sliding foreground uncovers them |

`config.json` per picture: `fg` (expression over `depth`, `isnet`, `birefnet`),
`amp` (maximum slide as a fraction of the picture's height), `window` (print
window of a mounted photograph: nothing moves outside it), `rigid_fg` (a person
in a photograph gets one constant depth, so the warp cannot deform them).

## Rules the assets are built to

- At offset 0, under `prefers-reduced-motion`, in print and without JS the page shows its own `<img>`; the stage is hidden.
- In a photograph of Marie the person is never inpainted or regenerated: `layers` moves her as one rigid cut-out of the original; `patch.webp` holds background only.
- `metrics.json` reports, per picture, the share of the picture that is invented at maximum offset (`layers_invented_share_*`) and, for the warp, the share stretched by more than 10 % / 25 %.

Model licences: Depth Anything V2 **Small** is Apache-2.0 (Base/Large are CC-BY-NC — do not switch without checking);
IS-Net and BiRefNet are MIT (via `rembg`); LaMa is Apache-2.0.
