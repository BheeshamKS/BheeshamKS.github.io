# Portfolio content draft

Status: draft for review. Facts checked on 2026-12-31.

---

## Software

### FreeFlow

**Tagline:** Voice to text, at your cursor, on any desktop.

**Description:**
FreeFlow is a desktop dictation app for Linux, Windows and macOS. Press a shortcut, speak, and your words are typed at the cursor in the app you are using. It runs speech recognition through Groq's Whisper Large v3 service and keeps your dictation history on your device.

**Platform:** Linux (Wayland and X11), Windows 10/11, macOS 11.0+ (and Android through FreeFlow Pocket). Built with Python 3.10+. MIT License. Needs a Groq API key.

**Main features (from the repo):**
- Global shortcut dictation into any app; text appears at the active cursor (~300 ms in the repo's words)
- Native text injection on Linux, Windows and macOS
- Whisper Large v3 speech recognition through Groq
- Microphone selection in Preferences
- Built-in updater that checks GitHub Releases (Auto-Update or Ask Before Updating)
- Floating waveform capsule while speaking
- Local history you can search, with word counts
- Custom shortcut and a setup wizard (`freeflow --setup`)

**Repo:** https://github.com/BheeshamKS/FreeFlow — verified: loads (HTTP 200)
**Download:** https://github.com/BheeshamKS/FreeFlow/releases/latest — verified: loads, latest release v1.3.1 (Windows installer/zip, Linux AppImage/deb/tar.gz, macOS dmg/tar.gz)

---

### FreeFlow Pocket

**Tagline:** FreeFlow dictation, made for Android.

**Description:**
FreeFlow Pocket brings the same idea to Android phones: fast, private voice dictation with the words going where you type. It uses a floating voice capsule, a Quick Settings tile and a custom keyboard. Speech goes to Groq's Whisper Large v3 service, and the API key is stored with Android's encrypted storage.

**Platform:** Android 8.0+ (API 26–35). Built with Kotlin and Jetpack Compose. MIT License. Needs a Groq API key.

**Main features (from the repo):**
- Floating voice capsule over any text box; hold-to-talk or tap-to-toggle
- Custom on-screen keyboard (Jetpack Compose) with the dictation mic built in
- Quick Settings tile that dictates and copies the text to the clipboard
- Capsule hides itself on password fields and secure screens
- Local, searchable dictation history with word counts and latency
- Settings backup and restore (JSON export/import)

**Repo:** https://github.com/BheeshamKS/FreeFlow-Pocket — verified: loads (HTTP 200)
**Download:** https://github.com/BheeshamKS/FreeFlow-Pocket/releases/latest — verified: loads, latest release v1.0.3 (APK and AAB)

---

### Render Night Mini

**Tagline:** Queue your `.blend` files and let Blender render them.

**Description:**
Render Night Mini is a small desktop app that renders a queue of `.blend` files through Blender's command line. It finds your Blender install, renders files one at a time and keeps a history of past queues. You can set frames and an output folder per file, and pause, resume or stop a queue.

**Platform:** Linux (AppImage), Windows (portable exe) and macOS (dmg). Built with Python 3.11+ and PySide6. Blender is not bundled; you use your own Blender install.

**Main features (from the repo):**
- Finds Blender installs on the system and remembers the chosen one
- Per-file frame modes: Default, Single frame, Range, Multiple ranges
- Output to the file's own output path or a chosen folder for that file
- Pause and Resume (resumes from the cancelled frame; paused queue survives a restart)
- Video output (MP4 and other FFmpeg containers) rendered through a temporary PNG/EXR frame pass
- History of the last 50 queues
- Shut down when done: a 30-second countdown with "Do not shut down" buttons in the window and in a desktop notification, and a soft chime at the start and every 5 seconds until cancelled
- "Todung" sound when a file finishes (off by default)
- Blocks system sleep while rendering or encoding

**Repo:** https://github.com/BheeshamKS/Render-Night-Mini — verified: loads (HTTP 200)
**Download:** https://github.com/BheeshamKS/Render-Night-Mini/releases/latest — verified: loads, latest release v0.2.0 (Linux AppImage, Windows portable exe, macOS arm64 dmg). Note from the repo: builds are unsigned (macOS is ad-hoc signed), so the OS may show a warning.

---

## Video work

Source checked: `videos_raw/` in this folder (17 files). The old site (main, `old-portfolio` branch and `gh-pages`) has no video files or video list, so everything below comes from the filenames in `videos_raw/` and a first-frame check.

### Selected work (3)

| # | File | What the frame shows | Title / description |
|---|---|---|---|
| 1 | `Website Hero Page video.mp4` (1920x1080, 30 fps, ~35 s) | Dark car on a highway, cuts to a ramp and a jump over a truck | This is the "car jumping through a ramp on a highway" piece. Real title: **missing**. |
| 2 | `MacBook Pro.mov` (1920x1080, 24 fps, ~12 s) | MacBook product shot on a dark set | This is the "MacBook animation". Real title: **missing**. |
| 3 | `drone.mov` (1920x1080, 24 fps, ~10 s) | Drone shot on a dark set | This is the "drone" piece. Real title: **missing**. |

### More work (14)

Product and device pieces:
- `airpod product animation.mp4` (square 1600x1600, ~15 s)
- `Apple Watch Ultra 2.mp4` (vertical 1080x1920, ~18 s)
- `controller.mp4` (square 1600x1600, ~23 s)
- `keyboard_v1_denoised.mp4` (square 1600x1600, ~15 s)
- `lens v2.mp4` (vertical 1080x1920, ~9 s)
- `perfume 2.mp4` (vertical 1080x1920, ~10 s)
- `scooter.mp4` (1920x1080, 24 fps, ~12.5 s)
- `sneakers.mp4` (square 1600x1600, ~12 s)
- `energy drink 1_YT.mp4` (vertical 1080x1920, ~10 s)

Vehicles:
- `Ferrari 488 Pista Widebody.mp4` (vertical 1080x1920, 24 fps, ~15 s)
- `Hoonicorn Ken Block.mp4` (1920x1080, ~12 s)
- `Lexus RCF Guibone 600hp.mp4` (vertical 1080x1920, ~15 s)

Other:
- `Si-Fi Gun.mp4` (1920x1080, ~9 s)
- `The Earth.mp4` (1920x1080, ~18 s)

### What is missing for the videos
- Real titles for all 17 pieces (filenames are working names only; several are vertical/square social crops, and two are "v1"/"v2" drafts).
- A one-line description for each piece (especially the three Selected work pieces and whether each shows a brand product for a client or as a personal study).
- Which file is the final cut where a v1/YT/final version exists.
- Any pieces not in `videos_raw/` (none were found in the old site or git history).
- If any brand thing was a paid client job, and if he may name the brand.

---

## Hero

**Name:** Bheesham Kumar Sajnani
**Title line:** 3D Animator — Product Visualization & Motion Graphics
**Short line:** I make 3D product visuals and motion graphics in Karachi. I'm open to remote work.
**Status note:** Sole 3D animator at Aydieo International · Open to remote work

---

## About

I'm a 3D animator based in Karachi. I work on product visualization and motion graphics, and I'm the only 3D animator at Aydieo International. I like turning a product into a clear, good-looking shot: the light, the materials, the camera and the motion. Outside of 3D I'm usually reading a book or tinkering with tech. I'm open to remote work.

(Optional short line: "I also build software tools when I need one." Software is secondary.)

---

## Section labels

- Selected work
- More work
- Software
- About
- Contact

---

## Contact

- Email: bheesham5564@gmail.com
- GitHub: https://github.com/BheeshamKS
- LinkedIn: https://linkedin.com/in/bheeshamks
- Instagram: https://instagram.com/polyblend_3d

Short line: "Have a project or a role in mind? Email is best."

---

## Footer

Made with Blender, a lot of patience, and a few scripts of my own.
