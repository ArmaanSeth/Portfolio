# Portfolio

A sketchbook you can flip through: my graphite and Procreate portraits, and the software I build.

Drawings and software projects. Plain HTML, CSS and JavaScript, no build step, so it can stay on GitHub Pages.

## Updating itself

Once a day GitHub runs `tools/update/update.js` (see `.github/workflows/update.yml`), which looks for new work and saves it to the site:

- **Drawings:** any new pin on the Pinterest boards `portraits`, `sketches` (sketchbook) or `digital` (iPad). A title typed on the pin becomes the drawing's title, and later changes to it follow too (this also goes for the drawings listed in `content.js`). Without one, the title in `content.js` or `auto.js` is used, which says "Untitled" for a new pin. If a pin's picture changes, so does the drawing. Delete a pin, or move it to another board, and the drawing leaves the site at the next update (drawings listed in `content.js` are only hidden, and return with their pin). Everything saved to those boards is shown, so keep other people's work on other boards.
- **Projects:** a new public repository with a description and a website link. To add one without a website, give the repository the topic `portfolio`; to keep one out, give it the topic `no-portfolio`.
- **Project pictures:** the first screenshot in each project's README, for all projects. Change it there and the site follows; without one, the project keeps the `image` set in `content.js`. It has to be a PNG, JPG or WebP under 3 MB, added to the README itself (dragged in on GitHub, or a file in the repository).
- **Star counts** next to projects.

What it finds goes into `auto.js`, where titles and notes can be edited and unwanted drawings deleted; they don't come back. Boards and rules are in `tools/update/settings.json`. To run it now: `node tools/update/update.js`, or "Run workflow" in the repository's Actions tab. GitHub pauses daily jobs after 60 days without a change to the repository; the Actions tab has a button to switch it back on.

## Updating it by hand

All text, projects and drawings live in `content.js`. The stickers on the cover are listed in `tools/stickers/stickers.js`; after changing them run `node tools/stickers/bake.js` to redraw the cover.

1. Put images (jpg/png/webp) and timelapse videos (mp4/webm) in `assets/art/`.
2. In `content.js`, list graphite/charcoal pieces under `paper` and Procreate pieces under `ipad`.
3. Add a line like `art("my-file", "Title", "graphite")` (the file name without `.jpg`). Pass a 4th value for the width/height ratio if it isn't 3:4, and a 5th for a timelapse video path on iPad pieces, which adds a Play timelapse button.
4. Put a small copy (about 480px wide) with the same name in `assets/art/thumbs/` for the contents pages.

Every drawing gets its own page in the sketchbook, in the order listed. Links like `#/sketchbook/3` open a specific page.

A drawing without `src` shows a placeholder construction sketch.

## The look

- `assets/ui/` holds the photographic surfaces: desk, paper, book cloth, linen, tape and the wire binding. `desk.webp` carries the sunlight and leaf shadows; `shade.webp` is a soft light that lies over everything.
- After changing `styles.css`, `main.js` or `content.js`, raise the `?v=` number in `index.html` so browsers fetch the new file.

## Running it locally

The page loads `content.js` and `main.js`, so open it through a local server rather than double-clicking the file:

    python -m http.server 5173

then visit http://localhost:5173.

## The previous portfolio

My earlier portfolio (2024, built with React) is kept as it was in [`frontend/`](frontend/).
