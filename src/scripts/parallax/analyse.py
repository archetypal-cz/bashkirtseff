# /// script
# requires-python = "==3.12.*"
# dependencies = ["torch", "transformers", "pillow", "numpy", "rembg[cpu]", "opencv-python-headless"]
# [tool.uv.sources]
# torch = { index = "pytorch-cpu" }
# [[tool.uv.index]]
# name = "pytorch-cpu"
# url = "https://download.pytorch.org/whl/cpu"
# explicit = true
# ///
"""Depth (Depth Anything V2 Small, Apache-2.0) + mattes (rembg: IS-Net, BiRefNet-lite) per image.

Usage: uv run analyse.py <work-dir> [slug=]<image> ...   (CPU, ~5-15 s per image and model)
"""
import sys, time, pathlib
import numpy as np
from PIL import Image
import torch
from transformers import pipeline
from rembg import remove, new_session

out = pathlib.Path(sys.argv[1]); srcs = sys.argv[2:]
pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device="cpu")
sessions = {m: new_session(m) for m in ("isnet-general-use", "birefnet-general-lite")}
for s in srcs:
    slug, _, path = s.rpartition('='); p = pathlib.Path(path); d = out / (slug or p.stem); d.mkdir(parents=True, exist_ok=True)
    im = Image.open(p).convert("RGB")
    t = time.time()
    pd = pipe(im)["predicted_depth"]
    dep = torch.nn.functional.interpolate(pd[None, None] if pd.ndim == 2 else pd[None], size=im.size[::-1], mode="bicubic", align_corners=False)[0, 0].numpy()
    dep = (dep - dep.min()) / (dep.max() - dep.min())
    Image.fromarray((dep * 65535).astype(np.uint16)).save(d / "depth16.png")
    Image.fromarray((dep * 255).astype(np.uint8)).save(d / "depth.png")
    print(d.name, im.size, "depth %.1fs" % (time.time() - t), flush=True)
    for m, sess in sessions.items():
        t = time.time()
        a = remove(im, session=sess, only_mask=True)
        a.save(d / f"matte-{m}.png")
        print("  matte", m, "%.1fs" % (time.time() - t), flush=True)
