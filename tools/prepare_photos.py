#!/usr/bin/env python3
"""
Get wedding photos ready for the website.

Photographer files are usually 10-25 MB each, which is far too big for a
web page (and GitHub limits files to 100 MB and repos to ~1 GB). This script
makes two small copies of every photo:

    assets/photos/<section>/name.jpg          ~2000px, for the full-screen viewer
    assets/photos/<section>/thumbs/name.jpg   ~800px, for the grid

It also turns photos the right way up and removes hidden location data (GPS).

Usage (run from the top folder of the website):

    python3 tools/prepare_photos.py  "PATH/TO/FOLDER/OF/PHOTOS"  SECTION

Examples:

    python3 tools/prepare_photos.py ~/Downloads/Highlights highlights
    python3 tools/prepare_photos.py ~/Downloads/Ceremony   ceremony
    python3 tools/prepare_photos.py ~/Desktop/Leelanau     updates/leelanau

SECTION must match a "folder" in _data/gallery.yml (or updates/<name> for a
blog post). Needs Pillow:  pip3 install pillow
"""
import re
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow isn't installed. Run:  pip3 install pillow   and try again.")

try:  # iPhone .HEIC photos, if pillow-heif is installed (pip3 install pillow-heif)
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

FULL_SIZE = 2000
THUMB_SIZE = 800
QUALITY = 82
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".heic"}


def clean_name(name: str) -> str:
    stem = Path(name).stem.lower()
    stem = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")
    return (stem or "photo") + ".jpg"


def save(im, path, size):
    copy = im.copy()
    copy.thumbnail((size, size), Image.LANCZOS)
    copy.save(path, "JPEG", quality=QUALITY, optimize=True, progressive=True)


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)

    src = Path(sys.argv[1]).expanduser()
    section = sys.argv[2].strip("/")
    site_root = Path(__file__).resolve().parent.parent
    out = site_root / "assets" / "photos" / section
    thumbs = out / "thumbs"
    thumbs.mkdir(parents=True, exist_ok=True)

    files = sorted(p for p in src.iterdir() if p.suffix.lower() in EXTS) if src.is_dir() else []
    if not files:
        sys.exit(f"No photos found in {src}")

    total = 0
    for i, f in enumerate(files, 1):
        name = clean_name(f.name)
        try:
            with Image.open(f) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")  # rotate + drop EXIF/GPS
                save(im, out / name, FULL_SIZE)
                save(im, thumbs / name, THUMB_SIZE)
        except Exception as e:  # keep going if one file is odd
            print(f"  ! skipped {f.name}: {e}")
            continue
        total += (out / name).stat().st_size + (thumbs / name).stat().st_size
        print(f"  [{i}/{len(files)}] {name}")

    print(f"\nDone: {len(files)} photos -> {out.relative_to(site_root)}  ({total / 1e6:.1f} MB)")
    print("Next: commit and push (or upload the folder on GitHub). The section appears on its own.")


if __name__ == "__main__":
    main()
