# Adding a New Video

The site serves its own videos. There is no YouTube, no CDN and no Git LFS.

## File layout

| Path | What it is | In git? |
| --- | --- | --- |
| `videos_raw/` | Your original videos. Never changed or deleted by the script. | No (gitignored) |
| `public/videos/` | Compressed web files. The site serves them at `/videos/...`. | Yes |
| `videos.json` | The video list the site reads. | Yes |
| `videos_raw/_test_out/` | Scratch output from test encodes. Safe to delete. | No (gitignored) |
| `compress_videos.py` | The script that does all of this. | Yes |

You need Python 3, `ffmpeg` and `ffprobe` on your PATH. Nothing else.

## Steps

1. Put the original video in `videos_raw/`.
   Supported: `.mp4`, `.mov`, `.m4v`, `.webm`, `.mkv`, `.avi`.

2. Optional: make 2 test encodes first and check the quality
   (gradients, dark scenes, fine edges).

   ```bash
   python3 compress_videos.py --test
   ```

   This encodes at most 2 clips (the first 2 by name) into
   `videos_raw/_test_out/` and prints the file paths and a view command.
   To test specific clips:

   ```bash
   python3 compress_videos.py --test "The Earth.mp4" "Ferrari 488 Pista Widebody.mp4"
   ```

3. Run the full encode.

   ```bash
   python3 compress_videos.py
   ```

   To see the plan without writing anything, add `--dry-run`.
   To process only some files, list them:
   `python3 compress_videos.py "The Earth.mp4"`.
   To re-encode files whose output is already newer than the input,
   add `--force`.

4. Edit the new entry in `videos.json`.

   ```json
   {
     "slug": "the-earth",
     "title": "The Earth",
     "description": "",
     "category": "Uncategorized",
     "order": 16,
     "featured": false,
     "source": "The Earth.mp4",
     "mp4": "/videos/the-earth.mp4",
     "preview": "/videos/the-earth-preview.mp4",
     "poster": "/videos/the-earth.webp"
   }
   ```

   You own these fields: `title`, `description`, `category`, `order`,
   `featured`. The script keeps your edits when you run it again.
   Do not edit the other fields: the script updates them on each run.

## What the script makes

For each original in `videos_raw/`:

- `<slug>.mp4`: H.264, native shape up to 1920 on the long side and 1440 on
  the short side (never upscaled), CRF 20, preset slow, yuv420p, faststart.
  AAC 256k audio if the source has sound. No audio track if the source is
  silent. Vertical 1080x1920 stays native; 1600x1600 squares become 1440x1440.
- `<slug>-preview.mp4`: a muted 5 s loop at 720p, CRF 23, preset slow.
- `<slug>.webp`: a 1080p poster frame (WebP quality 85).

It writes `videos.json` at the repo root. The site can import it with
`import videos from '../videos.json'` (from `src/`) and use the paths as they
are, because `public/videos/...` is served at `/videos/...`.

## Re-runs and limits

- The script skips a file when its output is newer than the input.
  It encodes only missing or outdated outputs.
- If you delete an original but keep its compressed files, the entry stays
  in `videos.json`.
- At the end the script prints a size report. It warns when one file is
  over 60 MB and stops when the total output is over 800 MB. Keep the whole
  `public/` folder under 1 GB.
- Do not commit `videos_raw/`. Only `public/videos/` and `videos.json` go
  in git.

## Per-file quality override

One file can use a different CRF (the quality setting; higher is smaller)
when it must fit under the 60 MB warning line. The default is CRF 20.
The override lives in the `OVERRIDES` map near the top of
`compress_videos.py`, keyed by the output slug:

```python
OVERRIDES = {
    "website-hero-page-video": {"crf": 20},
}
```

`website-hero-page-video` is set to CRF 20, the same as the default. The
entry stays so it can be lowered on its own if the total gets too big. The
override applies only to the main MP4. Preview and poster keep their own
settings. To add another one, add a line with its slug.
To re-encode that file with the new setting, run:

```bash
python3 compress_videos.py --force "Website Hero Page video.mp4"
```
