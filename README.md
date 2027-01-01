# Bheesham Kumar Sajnani — Portfolio

Source for https://bheeshamks.github.io. Built with Vite, React and TypeScript. The static site goes to `dist/`.

## Run locally

Needs Node 22 (Node 20.19+ also works) and npm.

```sh
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ at http://127.0.0.1:4173
npm run typecheck
```

Videos in `public/videos/` and the list in `videos.json` are part of the repo, so the site runs as is. Originals in `videos_raw/` stay on your machine and are not committed. To add or change a video, run `python3 compress_videos.py` and read `docs/ADDING_VIDEOS.md`.

All site copy lives in `src/data/content.ts`.

## Deploy to GitHub Pages

The workflow at `.github/workflows/pages.yml` builds the site and deploys `dist/` on every push to `main`.

1. Open the repo on GitHub: **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Push to `main`, or open the **Actions** tab and run **Deploy to GitHub Pages**.
4. The site goes live at https://bheeshamks.github.io/. The workflow log and the `github-pages` environment show the URL and status.

Notes:
- `base` is `/` in `vite.config.ts`.
- `public/.nojekyll` stops Pages from skipping the `assets/` folder.
- `public/404.html` is the not-found page. `public/robots.txt` allows crawlers.
- The old site is kept on the `old-portfolio` branch.
