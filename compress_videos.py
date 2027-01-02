#!/usr/bin/env python3
"""Compress portfolio videos for the website.

Reads originals from videos_raw/ and writes web files to public/videos/:

  <slug>.mp4          H.264, native shape up to 1920 long / 1440 short side
                      (no upscaling), CRF 20, preset slow, yuv420p,
                      faststart, AAC 256k audio if the source has sound
  <slug>-preview.mp4  Muted 5 s loop at 720p, CRF 23, preset slow
  <slug>.webp         1080p poster frame (WebP quality 85)

It also writes videos.json at the repo root. Hand edits to title, description,
category, order and featured are kept when you run it again.

Usage:
  python3 compress_videos.py --test            # 2 sample encodes into videos_raw/_test_out/
  python3 compress_videos.py --dry-run         # show what would happen
  python3 compress_videos.py                   # encode everything
  python3 compress_videos.py "The Earth.mp4"   # process only some files
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

# --- Settings ---------------------------------------------------------------

ROOT = Path(__file__).resolve().parent
RAW_DIR = ROOT / "videos_raw"
OUT_DIR = ROOT / "public" / "videos"   # served by Vite at /videos/...
JSON_PATH = ROOT / "videos.json"
TEST_DIR_NAME = "_test_out"            # inside videos_raw/, already gitignored

VIDEO_EXTS = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}

MAIN_LONG_SIDE = 1920     # cap on the longer side; 1080p and 1080x1920 stay native
MAIN_SHORT_SIDE = 1440    # cap on the shorter side; 1600x1600 becomes 1440x1440
MAIN_CRF = 20
# Per-file settings, keyed by output slug (the file name without extension).
# Supported keys: "crf" (main MP4 only; default MAIN_CRF).
OVERRIDES = {
    "website-hero-page-video": {"crf": 20},
}
# Public share URLs are pinned to these slugs, so keep them readable.
SLUG_OVERRIDES = {
    "BlenderInBlenderProductAnimation.mp4": "blender-in-blender",
    "iPhone 16 Pro Max Product Animation - Enhanced 4K.mp4": "iphone-16-pro-max",
    "Can PolyBlend Product AnimationHigh.mp4": "polyblend-energy-drink",
}
MAIN_PRESET = "slow"
MAIN_AUDIO_BITRATE = "256k"

PREVIEW_SECONDS = 5
PREVIEW_LONG_SIDE = 1280
PREVIEW_SHORT_SIDE = 720
PREVIEW_CRF = 23
PREVIEW_PRESET = "slow"

POSTER_LONG_SIDE = 1920
POSTER_SHORT_SIDE = 1080
POSTER_QUALITY = 85

WARN_MB = 60
STOP_MB = 800
MB = 1024 * 1024

# Fields that belong to Bheesham and are never overwritten by the script.
HAND_FIELDS = ("title", "description", "category", "order", "featured")
HAND_DEFAULTS = {"description": "", "category": "Uncategorized", "featured": False}


# --- Helpers ----------------------------------------------------------------

def run(cmd):
    """Run a command and stop with a clear error if it fails."""
    print("  $ " + " ".join(str(c) for c in cmd))
    subprocess.run(cmd, check=True)


def probe(path):
    """Return width, height, duration (seconds) and has_audio for a video."""
    cmd = [
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", str(path),
    ]
    data = json.loads(subprocess.run(cmd, check=True, capture_output=True, text=True).stdout)
    video = next(s for s in data["streams"] if s["codec_type"] == "video")
    has_audio = any(s["codec_type"] == "audio" for s in data["streams"])
    duration = float(data["format"].get("duration") or 0)
    return {
        "width": int(video["width"]),
        "height": int(video["height"]),
        "duration": duration,
        "has_audio": has_audio,
    }


def slugify(filename):
    """'The Earth.mp4' -> 'the-earth'."""
    stem = Path(filename).stem.lower()
    slug = "".join(c if c.isalnum() else "-" for c in stem)
    return "-".join(part for part in slug.split("-") if part) or "video"


def slug_for(filename):
    """Slug for a source file, honouring SLUG_OVERRIDES (pinned share URLs)."""
    return SLUG_OVERRIDES.get(filename) or slugify(filename)


def default_title(filename):
    stem = Path(filename).stem.replace("_", " ").strip()
    return stem[:1].upper() + stem[1:]


def scale_filter(width, height, max_long, max_short):
    """Scale down to fit max_long x max_short, never upscale, keep even size."""
    s = min(1.0, max_long / max(width, height), max_short / min(width, height))
    tw = max(2, int(width * s / 2) * 2)
    th = max(2, int(height * s / 2) * 2)
    return f"scale={tw}:{th}:flags=lanczos"


def main_cmd(src, dst, info, crf=MAIN_CRF):
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
        "-vf", scale_filter(info["width"], info["height"], MAIN_LONG_SIDE, MAIN_SHORT_SIDE),
        "-c:v", "libx264", "-crf", str(crf), "-preset", MAIN_PRESET,
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    ]
    if info["has_audio"]:
        cmd += ["-c:a", "aac", "-b:a", MAIN_AUDIO_BITRATE]
    else:
        cmd += ["-an"]
    return cmd + [str(dst)]


def preview_cmd(src, dst, info):
    return [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(src),
        "-t", str(PREVIEW_SECONDS), "-an",
        "-vf", scale_filter(info["width"], info["height"], PREVIEW_LONG_SIDE, PREVIEW_SHORT_SIDE),
        "-c:v", "libx264", "-crf", str(PREVIEW_CRF), "-preset", PREVIEW_PRESET,
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(dst),
    ]


def poster_cmd(src, dst, info):
    # Pick a frame a little way in, so intros/fades are avoided.
    at = min(2.0, info["duration"] * 0.25) if info["duration"] else 0.0
    return [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-ss", f"{at:.2f}", "-i", str(src),
        "-frames:v", "1", "-update", "1",
        "-vf", scale_filter(info["width"], info["height"], POSTER_LONG_SIDE, POSTER_SHORT_SIDE),
        "-c:v", "libwebp", "-quality", str(POSTER_QUALITY),
        str(dst),
    ]


def is_fresh(out_path, src_path):
    """True if the output exists and is newer than the input."""
    return out_path.exists() and out_path.stat().st_mtime > src_path.stat().st_mtime


def human_size(num_bytes):
    return f"{num_bytes / MB:.2f} MB"


def output_paths(out_dir, slug):
    return {
        "mp4": out_dir / f"{slug}.mp4",
        "preview": out_dir / f"{slug}-preview.mp4",
        "poster": out_dir / f"{slug}.webp",
    }


def url_for(path):
    """Repo-relative path as a site URL: public/videos/x.mp4 -> /videos/x.mp4."""
    try:
        rel = path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return path.as_posix()
    return "/" + rel[len("public/"):] if rel.startswith("public/") else "/" + rel


def rel_to_root(path):
    """Short path for messages; falls back to the full path outside the repo."""
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return str(path)


# --- videos.json ------------------------------------------------------------

def load_json(path):
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data = data.get("videos", [])
    return data if isinstance(data, list) else []


def url_to_path(url):
    """Turn a site URL such as /videos/x.mp4 into its file under public/."""
    rel = url.lstrip("/")
    for base in (ROOT, ROOT / "public"):
        p = base / rel
        if p.exists():
            return p
    return ROOT / rel


def merge_entries(existing, sources, out_dir):
    """Build the videos list. Keep hand edits, refresh paths, add new files."""
    by_slug = {e["slug"]: e for e in existing if isinstance(e, dict) and e.get("slug")}
    by_source = {e["source"]: e for e in existing if isinstance(e, dict) and e.get("source")}
    used_slugs = set(by_slug)
    next_order = max((e.get("order", 0) for e in existing if isinstance(e.get("order"), int)), default=0) + 1

    entries, kept = [], set()
    for src in sources:
        old = by_source.get(src.name) or by_slug.get(slug_for(src.name))
        slug = old["slug"] if old else slug_for(src.name)
        if slug in used_slugs and (old is None or old.get("slug") != slug):
            i = 2
            while f"{slug}-{i}" in used_slugs:
                i += 1
            slug = f"{slug}-{i}"
        used_slugs.add(slug)
        paths = output_paths(out_dir, slug)
        entry = {
            "slug": slug,
            "title": (old.get("title") if old else None) or default_title(src.name),
            "description": (old.get("description") if old else None) or HAND_DEFAULTS["description"],
            "category": (old.get("category") if old else None) or HAND_DEFAULTS["category"],
            "order": old.get("order") if old and isinstance(old.get("order"), int) else next_order,
            "featured": bool(old.get("featured")) if old else HAND_DEFAULTS["featured"],
            "source": src.name,
            "mp4": url_for(paths["mp4"]),
            "preview": url_for(paths["preview"]),
            "poster": url_for(paths["poster"]),
        }
        if entry["order"] == next_order:
            next_order += 1
        entries.append(entry)
        if old:
            kept.add(id(old))

    # Keep old entries whose raw file was deleted only if their outputs still exist.
    for old in existing:
        if id(old) in kept or not old.get("slug"):
            continue
        if all(url_to_path(url).exists() for url in (old.get("mp4"), old.get("preview"), old.get("poster")) if url):
            entries.append(old)
            print(f"  note: kept '{old['slug']}' (raw file is gone, outputs still exist)")

    entries.sort(key=lambda e: (e.get("order", 0), e.get("title", "")))
    return entries


def write_json(path, entries):
    text = json.dumps({"videos": entries}, indent=2, ensure_ascii=False) + "\n"
    if path.exists() and path.read_text(encoding="utf-8") == text:
        print(f"No change to {path.name}")
        return
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)
    print(f"Wrote {rel_to_root(path)} ({len(entries)} entries)")


# --- Main -------------------------------------------------------------------

def find_sources(raw_dir, names):
    if not raw_dir.is_dir():
        return []
    files = sorted(
        (p for p in raw_dir.iterdir() if p.is_file() and p.suffix.lower() in VIDEO_EXTS),
        key=lambda p: p.name.lower(),
    )
    if names:
        wanted = set(names)
        missing = wanted - {p.name for p in files}
        for name in sorted(missing):
            print(f"error: '{name}' is not in {raw_dir.name}/", file=sys.stderr)
        if missing:
            sys.exit(2)
        files = [p for p in files if p.name in wanted]
    return files


def encode_one(src, slug, out_dir, dry_run, force):
    """Encode mp4, preview and poster. Returns list of (path, size)."""
    info = probe(src)
    paths = output_paths(out_dir, slug)
    crf = OVERRIDES.get(slug, {}).get("crf", MAIN_CRF)
    made = []
    jobs = [
        ("mp4", main_cmd(src, paths["mp4"], info, crf)),
        ("preview", preview_cmd(src, paths["preview"], info)),
        ("poster", poster_cmd(src, paths["poster"], info)),
    ]
    for kind, cmd in jobs:
        dst = paths[kind]
        if not force and is_fresh(dst, src):
            print(f"  skip {kind} (up to date): {dst.name}")
            continue
        if dry_run:
            print(f"  would write {kind}: {dst.name}")
            print("    $ " + " ".join(str(c) for c in cmd))
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        run(cmd)
        made.append((dst, dst.stat().st_size))
    return made, paths, info


def main():
    parser = argparse.ArgumentParser(
        description="Compress videos from videos_raw/ into public/videos/ and update videos.json.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=(
            "Examples:\n"
            "  python3 compress_videos.py --test\n"
            "  python3 compress_videos.py --test \"The Earth.mp4\" \"Ferrari 488 Pista Widebody.mp4\"\n"
            "  python3 compress_videos.py --dry-run\n"
            "  python3 compress_videos.py\n"
        ),
    )
    parser.add_argument("files", nargs="*", metavar="FILE",
                        help="process only these files from videos_raw/ (default: all)")
    parser.add_argument("--test", action="store_true",
                        help="encode at most 2 test clips into videos_raw/_test_out/ (no site files are touched)")
    parser.add_argument("--dry-run", action="store_true",
                        help="show what would be encoded or skipped; write nothing")
    parser.add_argument("--force", action="store_true",
                        help="re-encode even if the output is newer than the input")
    parser.add_argument("--raw-dir", type=Path, default=RAW_DIR, help="folder with originals (default: videos_raw)")
    parser.add_argument("--out-dir", type=Path, default=OUT_DIR, help="folder for compressed files (default: public/videos)")
    parser.add_argument("--json", dest="json_path", type=Path, default=JSON_PATH, help="videos.json path (default: ./videos.json)")
    args = parser.parse_args()

    raw_dir = args.raw_dir if args.raw_dir.is_absolute() else ROOT / args.raw_dir
    out_dir = args.out_dir if args.out_dir.is_absolute() else ROOT / args.out_dir
    json_path = args.json_path if args.json_path.is_absolute() else ROOT / args.json_path

    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"error: {tool} is not installed or not on PATH")

    sources = find_sources(raw_dir, args.files)
    if not sources:
        print(f"No videos found in {raw_dir.name}/. Drop originals there and run again.")
        return 0

    # --- Test mode: 2 sample encodes into a scratch folder -----------------
    if args.test:
        if len(sources) > 2:
            print(f"Test mode: using the first 2 of {len(sources)} files (pass FILE names to pick others).")
            sources = sources[:2]
        test_dir = raw_dir / TEST_DIR_NAME
        print(f"Test encodes -> {test_dir}")
        results = []
        for src in sources:
            print(f"\n{src.name}")
            _, paths, info = encode_one(src, slug_for(src.name), test_dir, args.dry_run, force=True)
            results.append((src, paths, info))
        if args.dry_run:
            print("\nDry run: nothing was encoded.")
            return 0
        print("\nTest encodes ready:")
        for src, paths, info in results:
            print(f"  {src.name}: {info['width']}x{info['height']}, {info['duration']:.1f}s, "
                  f"audio={'yes' if info['has_audio'] else 'no'}")
            for kind in ("mp4", "preview", "poster"):
                p = paths[kind]
                print(f"    {kind:8} {rel_to_root(p)}  ({human_size(p.stat().st_size)})")
        first = results[0][1]["mp4"]
        print("\nTo view the first clip:")
        print(f"  ffplay -autoexit \"{first}\"")
        print(f"  xdg-open \"{first}\"")
        print("\nIf the quality is good, run the full encode: python3 compress_videos.py")
        return 0

    # --- Full mode ---------------------------------------------------------
    out_dir.mkdir(parents=True, exist_ok=True)
    total_bytes = 0
    report = []
    for src in sources:
        slug = slug_for(src.name)
        print(f"\n{src.name} -> {out_dir.name}/{slug}.*")
        made, paths, info = encode_one(src, slug, out_dir, args.dry_run, args.force)
        if args.dry_run:
            continue
        sizes = {kind: (p.stat().st_size if p.exists() else 0) for kind, p in paths.items()}
        video_bytes = sum(sizes.values())
        total_bytes += video_bytes
        report.append((slug, info, sizes, video_bytes))
        for kind, size in sizes.items():
            if size > WARN_MB * MB:
                print(f"  WARNING: {paths[kind].name} is {human_size(size)} (over {WARN_MB} MB)")
        if total_bytes > STOP_MB * MB:
            print(f"\nSTOP: total output is {human_size(total_bytes)}, over the {STOP_MB} MB limit.", file=sys.stderr)
            print("Remaining files were not encoded. Raise the size limit or lower quality first.", file=sys.stderr)
            break

    if args.dry_run:
        print("\nDry run: nothing was written. Run without --dry-run to encode.")
        return 0

    entries = merge_entries(load_json(json_path), sources, out_dir)
    write_json(json_path, entries)

    # --- Size report -------------------------------------------------------
    print("\nSize report")
    print(f"{'file':42} {'raw':>12} {'mp4':>11} {'preview':>11} {'poster':>10}")
    raw_total = 0
    for slug, info, sizes, video_bytes in report:
        raw_src = next(s for s in sources if slug_for(s.name) == slug)
        raw_bytes = raw_src.stat().st_size
        raw_total += raw_bytes
        print(f"{slug:42} {human_size(raw_bytes):>12} {human_size(sizes['mp4']):>11} "
              f"{human_size(sizes['preview']):>11} {human_size(sizes['poster']):>10}")
    print("-" * 90)
    saved = raw_total - total_bytes
    pct = (saved / raw_total * 100) if raw_total else 0
    print(f"{'Total':42} {human_size(raw_total):>12} {'':>11} {'':>11} {human_size(total_bytes):>10}")
    print(f"Saved {human_size(saved)} ({pct:.0f}%). Output total: {human_size(total_bytes)} "
          f"of {STOP_MB} MB limit.")
    if total_bytes > STOP_MB * MB:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
