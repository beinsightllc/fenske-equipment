#!/usr/bin/env python3
"""Make a 1024px JPEG texture for every inventory photograph."""
from pathlib import Path
from PIL import Image

src = Path("public/machines")
dst = Path("public/textures")
dst.mkdir(parents=True, exist_ok=True)
names = {
    "svl75.glb": "svl75.jpg",
    "u35.glb": "u35.jpg",
    "fox-dump.glb": "fox-dump.jpg",
    "bigtex.glb": "bigtex.jpg",
    "hd-bucket.glb": "hd-bucket.jpg",
    "snowblower.glb": "snowblower.jpg",
    "brush-cutter.glb": "cutter.jpg",
    "grapple.glb": "grapple.jpg",
    "grader.glb": "grader.jpg",
    "auger.glb": "auger.jpg",
    "forks.glb": "forks.webp",
    "coupler.glb": "coupler.jpg",
    "thumb.glb": "thumb.jpg",
    "bucket-12.glb": "bucket-tooth.jpg",
    "bucket-24.glb": "bucket-tooth.jpg",
    "grading-bucket.glb": "bucket-grade.jpg",
    "cutting-edge.glb": "edge.jpg",
}
for glb, photo in names.items():
    im = Image.open(src / photo).convert("RGB")
    im.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    im.save(dst / glb.replace(".glb", ".jpg"), "JPEG", quality=72, optimize=True)
    print(glb, im.size)
