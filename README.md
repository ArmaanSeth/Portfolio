# Portfolio

A sketchbook you can flip through: my graphite and Procreate portraits, and the software I build.

Drawings and software projects. Plain HTML, CSS and JavaScript, no build step, so it can stay on GitHub Pages.

## Updating it

All text, projects and drawings live in `content.js`.

1. Put images (jpg/png/webp) and timelapse videos (mp4/webm) in `assets/art/`.
2. In `content.js`, list graphite/charcoal pieces under `paper` and Procreate pieces under `ipad`.
3. Add a line like `art("my-file", "Title", "graphite")` (the file name without `.jpg`). Pass a 4th value for the width/height ratio if it isn't 3:4, and a 5th for a timelapse video path on iPad pieces, which adds a Play timelapse button.
4. Put a small copy (about 480px wide) with the same name in `assets/art/thumbs/` for the contents pages.

Every drawing gets its own page in the sketchbook, in the order listed. Links like `#/sketchbook/3` open a specific page.

A drawing without `src` shows a placeholder construction sketch.

## Running it locally

The page loads `content.js` and `main.js`, so open it through a local server rather than double-clicking the file:

    python -m http.server 5173

then visit http://localhost:5173.

## The previous portfolio

My earlier portfolio (2024, built with React) is kept as it was in [`frontend/`](frontend/).
