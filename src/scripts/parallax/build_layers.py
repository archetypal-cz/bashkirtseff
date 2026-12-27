# /// script
# requires-python = "==3.12.*"
# dependencies = ["torch==2.6.*", "pillow", "numpy", "opencv-python-headless"]
# [tool.uv.sources]
# torch = { index = "pytorch-cpu" }
# [[tool.uv.index]]
# name = "pytorch-cpu"
# url = "https://download.pytorch.org/whl/cpu"
# explicit = true
# ///
"""Build parallax assets for one image and measure what is machine-made.

Two methods, both leaving the original file untouched:

  layers  foreground cut-out (original pixels + matte alpha) that slides a few
          pixels over the unmodified original; a thin inpainted "patch" ring
          hides the stale copy of the foreground that the slide would reveal.
  warp    a small greyscale depth map; the browser displaces the original's own
          pixels by depth (no pixels invented, some stretched).

Usage: build_layers.py <config.json> <slug> <work-dir> <out-dir> [--lama models/big-lama.pt]
Inputs expected in <work-dir>/<slug>/: depth16.png, matte-*.png (from analyse.py).
"""
import json, sys, pathlib, argparse, io
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("config"); ap.add_argument("slug"); ap.add_argument("work"); ap.add_argument("out")
ap.add_argument("--lama", default=None); ap.add_argument("--sim", action="store_true")
args = ap.parse_args()
cfg = json.load(open(args.config))[args.slug]
work = pathlib.Path(args.work) / args.slug
out = pathlib.Path(args.out) / args.slug; out.mkdir(parents=True, exist_ok=True)

orig_full = Image.open(cfg["src"]).convert("RGB")
scale = min(1.0, cfg.get("max_side", 1000) / max(orig_full.size))
W, H = round(orig_full.width * scale), round(orig_full.height * scale)
orig = orig_full.resize((W, H), Image.LANCZOS) if scale < 1 else orig_full
O = np.asarray(orig).astype(np.float32)


def load(name):
    return np.asarray(Image.open(work / name).resize((W, H), Image.LANCZOS)).astype(np.float32)


depth = load("depth16.png") / 65535.0
mattes = {p.stem.replace("matte-", "").split("-")[0]: load(p.name) / 255.0 for p in work.glob("matte-*.png")}

# ---- foreground alpha -------------------------------------------------------
# cfg["fg"] is a small expression over: depth, isnet, birefnet (all 0..1 arrays)
a = eval(cfg["fg"], {"np": np, "depth": depth, **mattes}).astype(np.float32)
a = np.clip((a - 0.08) / 0.84, 0, 1)                      # drop matte haze, keep soft edge
a = np.maximum(a, cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))))  # close hairline seams between unioned mattes
a = cv2.erode(a, np.ones((3, 3), np.uint8))               # pull the edge in 1px: less background fringe
amp = cfg.get("amp", 0.012)                                # max slide, fraction of image height
A = max(2, round(amp * H))

# fade the moving layer out towards the picture's edge (or the print window of a
# mounted photograph): where a figure is cut by the frame a rigid slide would
# otherwise tear along the frame.
edge = np.ones((H, W), np.uint8)
if "window" in cfg:                                        # x0,y0,x1,y1,r in fractions of W/H/W
    x0, y0, x1, y1, r = cfg["window"]
    edge[:] = 0
    cv2.rectangle(edge, (round(x0 * W) + round(r * W), round(y0 * H)), (round(x1 * W) - round(r * W), round(y1 * H)), 1, -1)
    cv2.rectangle(edge, (round(x0 * W), round(y0 * H) + round(r * W)), (round(x1 * W), round(y1 * H) - round(r * W)), 1, -1)
    for cx in (round(x0 * W) + round(r * W), round(x1 * W) - round(r * W)):
        for cy in (round(y0 * H) + round(r * W), round(y1 * H) - round(r * W)):
            cv2.circle(edge, (cx, cy), round(r * W), 1, -1)
edge = cv2.copyMakeBorder(edge, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
edist = cv2.distanceTransform(edge, cv2.DIST_L2, 5)[1:-1, 1:-1]
fade = np.clip((edist - 1) / (2.5 * A), 0, 1); fade = fade * fade * (3 - 2 * fade)
a_fg = a * fade

# ---- patch: inpaint only what the slide can reveal ---------------------------
hole = cv2.dilate((a > 0.02).astype(np.uint8), np.ones((3, 3), np.uint8))
dist_in = cv2.distanceTransform(hole, cv2.DIST_L2, 5)     # depth inside the silhouette
ring = np.clip((A + 6 - dist_in) / 4.0, 0, 1) * hole * fade   # 1 near the edge, 0 deeper than A+6
method = cfg.get("inpaint", "lama")
if method == "lama" and args.lama:
    import torch
    model = torch.jit.load(args.lama, map_location="cpu").eval()
    ph, pw = (8 - H % 8) % 8, (8 - W % 8) % 8
    img_t = torch.from_numpy(np.pad(O / 255, ((0, ph), (0, pw), (0, 0)), mode="reflect")).permute(2, 0, 1)[None]
    m_t = torch.from_numpy(np.pad(hole.astype(np.float32), ((0, ph), (0, pw)), mode="reflect"))[None, None]
    with torch.inference_mode():
        res = model(img_t, m_t)[0].permute(1, 2, 0).numpy()[:H, :W] * 255
    inp = res.astype(np.float32)
else:
    method = "telea"
    inp = cv2.inpaint(np.asarray(orig)[..., ::-1].copy(), hole, 5, cv2.INPAINT_TELEA)[..., ::-1].astype(np.float32)
inp = np.where(hole[..., None] > 0, inp, O)                # never touch pixels outside the hole


def rgba(rgb, alpha):
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")


def save_webp(im, path, q):
    im.save(path, "WEBP", quality=q, alpha_quality=90, method=6)
    return path.stat().st_size


sizes = {}
sizes["fg.webp"] = save_webp(rgba(O, a_fg), out / "fg.webp", cfg.get("q", 86))
sizes["patch.webp"] = save_webp(rgba(inp, ring), out / "patch.webp", 80)

# ---- depth map for the warp method ------------------------------------------
dsmall_w = cfg.get("depth_w", 384)
d = depth.copy()
if cfg.get("rigid_fg"):                                    # a person in a photograph moves as one rigid piece
    core = a > 0.5
    d = np.where(core, np.median(depth[core]), depth)
lo, hi = np.percentile(d, [2, 98]); d = np.clip((d - lo) / (hi - lo), 0, 1)
d = cv2.GaussianBlur(d, (0, 0), max(1.0, 0.004 * H))
border = np.clip((edist - 1) / (3.0 * A), 0, 1); border = border * border * (3 - 2 * border)
d = 0.5 + (d - 0.5) * border                               # no displacement at the frame / outside the print window (baked in)
d_img = Image.fromarray((d * 255).astype(np.uint8)).resize((dsmall_w, round(dsmall_w * H / W)), Image.LANCZOS)
d_img.save(out / "depth.png", optimize=True); sizes["depth.png"] = (out / "depth.png").stat().st_size
d_img.save(out / "depth.webp", "WEBP", quality=80, method=6); sizes["depth.webp"] = (out / "depth.webp").stat().st_size
d_rt = np.asarray(Image.open(out / "depth.webp").convert("L").resize((W, H), Image.BILINEAR)).astype(np.float32) / 255

b = io.BytesIO(); orig.save(b, "WEBP", quality=82, method=6); ref_webp = b.tell()

# ---- simulate + measure -----------------------------------------------------
def shift(arr, dy):
    M = np.float32([[1, 0, 0], [0, 1, dy]])
    return cv2.warpAffine(arr, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def layers_frame(t):
    dy = t * A
    af = shift(a_fg, dy)[..., None]; cf = shift(O, dy)
    base = O * (1 - ring[..., None]) + inp * ring[..., None]
    w_patch = ring * (1 - af[..., 0])                       # weight of invented pixels in the final picture
    return base * (1 - af) + cf * af, w_patch


PIVOT = 0.5


def warp_field(t, amp_px):
    return (t * amp_px * (d_rt - PIVOT) * 2).astype(np.float32)        # px, +down ; near and far move opposite ways


def warp_frame(t, amp_px=None):
    amp_px = A / 2 if amp_px is None else amp_px           # same relative near/far travel as the layers
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    src = ys.copy()
    for _ in range(4):                                     # fixed-point: y_src = y - disp(y_src)
        disp = cv2.remap(warp_field(t, amp_px), xs, src, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        src = (ys - disp).astype(np.float32)
    fr = cv2.remap(O, xs, src, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    stretch = np.abs(np.gradient(src, axis=0) - 1)         # 0 = unstretched
    return fr, stretch


metrics = {"slug": args.slug, "layer_px": [W, H], "amp": amp, "amp_px": A, "inpaint": method, "sizes": sizes,
           "ref_original_bytes": pathlib.Path(cfg["src"]).stat().st_size, "ref_webp_q82_same_px": ref_webp,
           "fg_cover": float((a_fg > 0.5).mean())}
res = {}
for t in (-1, 1):
    fr, wp = layers_frame(t)
    res[t] = (fr, wp)
metrics["layers_invented_share_weighted"] = float(max(res[t][1].mean() for t in res))
metrics["layers_invented_share_px_gt_half"] = float(max((res[t][1] > 0.5).mean() for t in res))
metrics["layers_patch_area_share"] = float((ring > 0.5).mean())
metrics["hole_area_share"] = float(hole.mean())
f0, _ = layers_frame(0)
metrics["layers_rest_composite_maxdiff_vs_orig"] = float(np.abs(f0 - O).max())
metrics["layers_rest_composite_px_differing_gt2"] = float((np.abs(f0 - O).max(-1) > 2).mean())
wf, st = warp_frame(1)
metrics["warp_invented_share"] = 0.0
metrics["warp_stretched_share_gt10pct"] = float((st > 0.10).mean())
metrics["warp_stretched_share_gt25pct"] = float((st > 0.25).mean())
metrics["warp_max_disp_px"] = float(np.abs(warp_field(1, A / 2)).max())
json.dump(metrics, open(out / "metrics.json", "w"), indent=1)
print(json.dumps(metrics))

if args.sim:
    sim = out / "sim"; sim.mkdir(exist_ok=True)
    orig.save(sim / "flat.png")
    for t in (-1, 1):
        Image.fromarray(np.clip(res[t][0], 0, 255).astype(np.uint8)).save(sim / f"layers_{'m' if t < 0 else 'p'}1.png")
        Image.fromarray(np.clip(warp_frame(t)[0], 0, 255).astype(np.uint8)).save(sim / f"warp_{'m' if t < 0 else 'p'}1.png")
    # where the machine-made pixels are (magenta) at max offset
    vis = O * 0.45 + 255 * 0.55 * np.dstack([res[1][1], res[1][1] * 0, res[1][1]]) + O * 0.55 * (1 - res[1][1][..., None])
    Image.fromarray(np.clip(vis, 0, 255).astype(np.uint8)).save(sim / "layers_invented_map.png")
    Image.fromarray(np.clip(inp, 0, 255).astype(np.uint8)).save(sim / "inpainted_plate_full.png")  # diagnostic only, never shipped
    # animated comparison, exaggerated 1x and true amplitude
    for name, fn in (("layers", lambda t: layers_frame(t)[0]), ("warp", lambda t: warp_frame(t)[0])):
        frames = [Image.fromarray(np.clip(fn(np.sin(2 * np.pi * k / 24)), 0, 255).astype(np.uint8)).resize((W // 2, H // 2), Image.LANCZOS) for k in range(24)]
        frames[0].save(sim / f"{name}.webp", save_all=True, append_images=frames[1:], duration=80, loop=0, quality=80)
