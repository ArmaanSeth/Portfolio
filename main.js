(() => {
  // what's written by hand (content.js), with whatever has arrived by itself (auto.js) in front
  const D = window.PORTFOLIO, A = { stars: {}, images: {}, paper: [], ipad: [], projects: [], ...window.PORTFOLIO_AUTO };
  for (const k of ["paper", "ipad", "projects"]) D[k] = [...A[k], ...D[k]];
  for (const k of ["paper", "ipad"]) D[k] = D[k].filter((d) => !(A.gone || []).includes(d.src)); // its pin was deleted
  for (const d of [...D.paper, ...D.ipad]) d.title = (A.titles && A.titles[d.src]) || d.title; // a title typed on Pinterest wins
  for (const d of [...D.paper, ...D.ipad]) { const s = (A.swaps || {})[d.src]; if (s) Object.assign(d, { src: s.src, thumb: s.thumb, ratio: s.ratio }); } // its pin got another picture
  for (const p of D.projects) for (const l of p.links) p.image = A.images[l.href.split("/").slice(-2).join("/")] || p.image; // the README's screenshot wins
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k === "style") el.style.cssText = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
    return el;
  };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const book = $(".book"), stage = $(".pages"), tabsNav = $(".tabs");
  const corner = $(".corner"), backBtn = $(".back");
  const flap = $(".flap"), shade = $(".fold-shadow"), bendFront = $(".bend-front"), bendShade = $(".bend-shade"), bendGround = $(".bend-ground"), bendSheet = $(".bend-sheet");
  document.title = `${D.name}'s sketchbook`;

  /* ======================================================
     Spiral binding: one wire coil per hole, sized to the book
     ====================================================== */
  const spiral = $(".spiral:not(.spiral--front)"), wireFront = $(".spiral--front");
  function drawSpiral() {
    // the wire is a rendered image of one loop pair, repeated down the edge (assets/ui/wire*.webp)
    const H = book.clientHeight, rem = spiral.offsetWidth / 5.375; // one unit of the wire's own scale (see --u in styles.css)
    const n = Math.max(8, Math.floor((H - rem) / (rem * 1.875))), pitch = (H - rem) / n;
    for (const el of [spiral, wireFront]) { el.style.setProperty("--pitch", `${pitch}px`); el.style.height = `${n * pitch}px`; }
  }

  /* ======================================================
     Placeholder sketch until a real image is added
     ====================================================== */
  const NS = "http://www.w3.org/2000/svg";
  function sketch(ratio) {
    const W = 600, H = Math.round(W / ratio), cx = W / 2, cy = H * 0.42, r = W * 0.24;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.innerHTML = `<rect width="${W}" height="${H}" fill="#dfe2e0"/><g stroke="#24508f" stroke-opacity=".5" fill="none" stroke-width="1.5">
      <circle cx="${cx}" cy="${cy}" r="${r}"/><ellipse cx="${cx}" cy="${cy}" rx="${r * .32}" ry="${r}"/>
      <line x1="${cx}" y1="${cy - r * 1.15}" x2="${cx}" y2="${cy + r * 1.6}"/><line x1="${cx - r * 1.1}" y1="${cy}" x2="${cx + r * 1.1}" y2="${cy}"/></g>`;
    return svg;
  }
  // Online, pictures come from jsDelivr, which serves the files of this repository: Vercel's connection stalls on some
  // networks when much is sent at once. Whatever is not there (yet) comes from the site itself.
  // (jsDelivr can take 12 hours to notice that a file was replaced. A new file name shows at once.)
  const STORE = /^(localhost|127\.|\[|$)/.test(location.hostname) && !/[?&]store\b/.test(location.search) ? "" : "https://cdn.jsdelivr.net/gh/ArmaanSeth/Portfolio@main/";
  const stored = (url) => url && STORE + url;
  if (STORE) document.addEventListener("error", (e) => { // not in the store: use the site's own
    const src = e.target.getAttribute && e.target.getAttribute("src");
    if (src && src.startsWith(STORE)) e.target.src = src.slice(STORE.length);
  }, true);
  const picture = (d, thumb) => d.src
    ? h("img", { "data-thumb": !thumb && d.thumb, "data-full": !thumb && d.src, src: stored(thumb ? d.thumb || d.src : d.thumb), alt: thumb ? "" : `${d.title}, ${d.note}`, fetchpriority: thumb ? "low" : null, decoding: "async", draggable: "false" })
    : sketch(d.ratio || 0.75);

  // No two pictures are taped down alike: each strip sits, tilts and is torn off a little differently.
  // The differences come from the picture's own address, so a picture looks the same on every visit.
  function tape(key, k, cls = "tape") {
    let n = 2166136261;
    for (const ch of `${key}#${k}`) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
    const vary = (by) => { n = Math.imul(n ^ (n >>> 15), 2246822519); n ^= n >>> 13; return ((n >>> 0) / 2147483648 - 1) * by; };
    vary(1);
    const middle = cls !== "tape"; // one strip at the top edge can slide along it; the corner ones must keep hold of their corner
    return h("span", { class: cls, style: `translate:${vary(middle ? 55 : 8).toFixed(1)}% ${vary(middle ? 12 : 16).toFixed(1)}%;rotate:${vary(middle ? 5 : 11).toFixed(1)}deg;scale:${(1 + vary(0.1)).toFixed(3)} 1` });
  }

  /* ======================================================
     Fetching the big pictures
     From the store, or else from the site itself in small pieces, where a piece that stalls is asked for again.
     Until a drawing has arrived it shows its small version.
     ====================================================== */
  const fetched = new Map(); // address -> promise of the finished picture
  async function inPieces(url) {
    if (location.protocol === "file:") return url;
    const size = 48 * 1024, parts = [];
    let have = 0, total = Infinity, type = "";
    while (have < total) {
      for (let tries = 1; ; tries++) {
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 2500 * tries);
        try {
          const res = await fetch(url, { headers: { Range: `bytes=${have}-${have + size - 1}` }, signal: stop.signal });
          if (!res.ok) throw new Error(`${url}: ${res.status}`);
          const whole = res.status !== 206; // this server only sends whole files
          if (whole) { clearTimeout(timer); parts.length = have = 0; }
          const part = await res.arrayBuffer();
          if (!part.byteLength) throw new Error(`${url}: empty`);
          total = whole ? part.byteLength : +res.headers.get("Content-Range").split("/")[1];
          type = res.headers.get("Content-Type"); parts.push(part); have += part.byteLength;
          break;
        } catch (e) { if (tries === 5) throw e; } finally { clearTimeout(timer); }
      }
    }
    return URL.createObjectURL(new Blob(parts, { type }));
  }
  async function fromStore(url) {
    const res = await fetch(STORE + url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return URL.createObjectURL(await res.blob());
  }
  const fetchBig = (url) => {
    if (!fetched.has(url)) fetched.set(url, (STORE ? fromStore(url).catch(() => inPieces(url)) : inPieces(url)).catch((e) => { fetched.delete(url); throw e; })); // a failed one is tried afresh next time
    return fetched.get(url);
  };
  // swap the small versions in `root` for the full pictures, a few at a time
  async function sharpen(root) {
    const list = root.matches("img") ? [root] : [...root.querySelectorAll("img[data-full]")];
    const next = async () => { for (let img; (img = list.shift());) await one(img); };
    const one = async (img) => {
      const url = img.dataset.full;
      if (!url) return;
      try {
        const src = await fetchBig(url), ready = new Image();
        ready.src = src; await ready.decode();
        img.src = src; delete img.dataset.full;
      } catch { if (!img.getAttribute("src")) img.src = url; }
    };
    await Promise.all([next(), next(), next()]);
  }
  // the book's own materials; styles.css uses each as var(--name)
  const wideOrTall = matchMedia("(max-width: 760px)");
  async function materials() {
    const t = wideOrTall.matches ? "-tall" : "";
    const list = { cloth: "cloth.webp", [`stickers${t}`]: `stickers${t}.webp?v=2`, linen: "linen.webp?v=7", [`cast-book${t}`]: `cast-book${t}.webp?v=8`,
      [`cast-cover${t}`]: `cast-cover${t}.webp?v=8`, [`cast-curl${t}`]: `cast-curl${t}.webp?v=8`, glass: "glass.webp?v=3", "glass-tall": "glass-tall.webp?v=3" };
    const left = Object.entries(list), style = document.documentElement.style;
    const next = async () => {
      for (let one; (one = left.shift());) {
        const url = `assets/ui/${one[1]}`;
        const src = await fetchBig(url).catch(() => url);
        style.setProperty(`--${one[0]}`, `url("${new URL(src, location.href)}")`);
      }
    };
    await Promise.all([next(), next(), next()]);
  }
  wideOrTall.addEventListener("change", materials);
  materials();

  /* ======================================================
     Build the pages
     ====================================================== */
  const pages = []; // { id, section, el }
  const add = (id, section, label, el) => {
    el.classList.add("page");
    el.setAttribute("aria-label", label);
    el.tabIndex = -1;
    el.append(h("canvas", { class: "ink", "aria-hidden": "true" }));
    pages.push({ id, section, el });
    stage.insertBefore(el, $(".dog"));
  };
  // The name hovers in the air beside the closed book, so its shadow is a thing of its own, lying on the desk below.
  // phones have desk to spare above the book: a kneaded eraser and a sharpener lie there
  $(".desk").prepend(h("div", { class: "loose", "aria-hidden": "true" }, ["kneaded", "sharpener"].map((n) =>
    h("img", { class: `loose__${n}`, src: `assets/ui/${n}.webp`, alt: "", draggable: "false" }))));

  const desk = $(".desk"), hoverText = (hidden) => [
    h(hidden ? "div" : "h1", { class: "hand hover__name" }, D.name.split(" ").map((w) => h("span", { text: `${w} ` }))),
    h("p", { class: "hover__line" }, D.tagline.split(/(?<=\.) /).map((t) => h("span", { text: `${t} ` })))];
  const hover = h("div", { class: "hover" },
    h("div", { class: "hover__shadow", "aria-hidden": "true" }, h("div", {}, hoverText(true))),
    h("div", { class: "hover__text" }, h("div", {}, hoverText(false))));
  desk.append(hover);
  let passing = false; // only passing the closed cover on the way to or from the iPad
  const viewCover = (on) => { desk.classList.toggle("at-cover", on); hover.setAttribute("aria-hidden", String(!on)); };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduceMotion.matches || !desk.classList.contains("at-cover")) return;
    hover.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3)); hover.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
  }, { passive: true });
  setTimeout(() => desk.classList.add("is-ready"), 150); // the first view is simply there; later ones glide
  const indexOf = (id) => pages.findIndex((p) => p.id === id);
  const write = (text, cls = "") => h("h2", { class: `hand write ${cls}`, text, style: `--d:${Math.min(1400, 300 + text.length * 55)}ms` });

  add("cover", "cover", "Cover", h("section", { class: "page--cover" },
    h("div", { class: "cover__board", "aria-hidden": "true" }),
    // one lit picture, glare and all (made by tools/stickers)
    h("div", { class: "stickers" }, h("p", { class: "stickers__quote", text: `“${D.quote}”` })),
    h("div", { class: "cover__inside", "aria-hidden": "true" }, h("div", { class: "cover__sheets" }), h("div", { class: "cover__dusk" })),
    h("div", { class: "cover__shade", "aria-hidden": "true" }),
    h("div", { class: "cover__edge cover__edge--side", "aria-hidden": "true" })));

  function drawings(section, title, lede, list, kind) {
    const first = pages.length + 1;
    add(section, section, `${title}, contents`, h("section", {},
      h("div", { class: "page__inner" },
        write(title),
        h("p", { class: "lede", text: lede }),
        h("ul", { class: "contents" }, list.map((d, i) => h("li", {},
          h("button", { type: "button", onclick: () => go(`${section}/${i + 1}`, { focus: true }) },
            h("span", { class: "thumb" }, picture(d, true)),
            h("span", { class: "hand" }, h("span", { class: "pg", text: `p.${first + i + 1}` }), d.title))))))));

    list.forEach((d, i) => {
      const frame = h("div", { class: `frame frame--${kind}` },
        kind === "paper" && [tape(d.src || d.title, 1), tape(d.src || d.title, 2)],
        picture(d));
      let playing = false;
      const play = d.video && h("button", { type: "button", class: "btn", text: "Play timelapse", onclick: () => {
        playing = !playing;
        frame.querySelector("img, svg, video").replaceWith(playing
          ? h("video", { src: d.video, controls: true, playsinline: true, autoplay: true, muted: true, "aria-label": `Timelapse of ${d.title}` })
          : picture(d));
        sharpen(frame);
        play.textContent = playing ? "Show finished piece" : "Play timelapse";
      } });
      add(`${section}/${i + 1}`, section, d.title, h("section", { class: `page--art${(d.ratio || 0.75) > 1 ? " page--wide" : ""}`, style: `--r:${d.ratio || 0.75}` },
        h("div", { class: "page__inner" },
          h("figure", { class: "art" },
            h("div", { class: "art__stage" }, frame),
            h("figcaption", { class: "art__caption" },
              h("span", { class: "art__count", text: `${i + 1} of ${list.length}` }),
              write(d.title),
              h("p", { text: d.year ? `${d.note}, ${d.year}` : d.note }),
              play,
              h("button", { type: "button", class: "link-btn", text: `All ${title === "iPad" ? "iPad pieces" : "drawings"}`, onclick: () => go(section, { focus: true }) }))))));
    });
  }
  drawings("sketchbook", "Sketchbook", "Graphite and charcoal, mostly from the spiral pad. Pick one, or turn the page.", D.paper, "paper");
  // The Procreate section: an iPad lying on the page (switch with ipadView in content.js)
  // ?ipad=desk / ?ipad=device / ?ipad=pages in the address overrides the setting, to compare them
  const IPAD_VIEW = new URLSearchParams(location.search).get("ipad") || D.ipadView || "device";
  const deskMode = IPAD_VIEW === "desk";
  const deskIpad = h("div", { class: "desk-ipad", "aria-hidden": "true" }, h("div", { class: "desk-ipad__holder" }));
  let device = null;
  // upright or on its side: follows the window until you turn it yourself
  const narrow = matchMedia("(max-width: 1000px)"), root = document.documentElement;
  let tall = false, turned = false, turning = false;
  const turnBtn = h("button", { type: "button", class: "turn-ipad", text: "turn me", onclick: () => turnIpad() });
  const setTall = (v) => { tall = v; root.classList.toggle("ipad-tall", v); turnBtn.setAttribute("aria-label", v ? "Turn the iPad sideways" : "Turn the iPad upright"); };
  setTall(narrow.matches);
  narrow.addEventListener("change", () => { if (!turned) setTall(narrow.matches); });
  async function turnIpad() {
    if (turning) return;
    turned = true; turning = true;
    const holder = deskIpad.firstElementChild, long = () => Math.max(holder.offsetWidth, holder.offsetHeight), before = long();
    device.resetZoom();
    if (reduceMotion.matches) setTall(!tall);
    else {
      // the screen goes dark, the slab swings round on the cloth, and the picture comes back the right way up
      device.el.classList.add("is-turning");
      await new Promise((done) => setTimeout(done, 150));
      setTall(!tall);
      const k = before / long(), a = tall ? -90 : 90;
      await holder.animate([
        { transform: `rotate(${a}deg) scale(${k})` },
        { transform: `rotate(${a / 2}deg) scale(${((k + 1) / 2) * 1.03})` },
        { transform: "none" }], { duration: 760, easing: "cubic-bezier(.45, .05, .25, 1)" }).finished.catch(() => {});
      device.el.classList.remove("is-turning");
    }
    turning = false;
  }
  if (IPAD_VIEW === "pages") drawings("ipad", "iPad", "Painted in Procreate on the iPad.", D.ipad, "ipad");
  else if (deskMode) {
    // the iPad takes the sketchbook's place on the desk
    device = ipad(D.ipad);
    deskIpad.firstElementChild.append(device.el);
    $(".desk").append(deskIpad, turnBtn);
    add("ipad", "ipad", "iPad", h("section", { class: "page--blank" }));
  } else {
    device = ipad(D.ipad);
    add("ipad", "ipad", "iPad", h("section", { class: "page--device" },
      h("div", { class: "page__inner" },
        h("div", { class: "device-head" }, write("iPad"), h("p", { class: "lede", text: "Painted in Procreate. Tap a piece to open it." })),
        h("div", { class: "device-wrap" }, device.el))));
  }

  function ipad(list) {
    const clock = h("span", { class: "status__time" });
    const tickClock = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
    tickClock(); setInterval(tickClock, 20000);

    const tiles = list.map((d, i) => h("button", { type: "button", class: "tile", onclick: () => open(i) },
      h("span", { class: "tile__art" }, picture(d, true)),
      h("span", { class: "tile__title", text: d.title }),
      h("span", { class: "tile__meta", text: d.note })));
    const artBox = h("div", { class: "view__art" });
    const title = h("span", { class: "view__title" }), count = h("span", { class: "view__count" });
    const play = h("button", { type: "button", class: "view__btn", hidden: true, text: "Play timelapse" });
    const zoomOut = h("button", { type: "button", class: "view__btn", "aria-label": "Zoom out", text: "−", onclick: () => zoomBy(1 / 1.5) });
    const zoomNow = h("button", { type: "button", class: "view__btn zoom__now", "aria-label": "Back to full size view", text: "100%", onclick: () => resetZoom() });
    const zoomIn = h("button", { type: "button", class: "view__btn", "aria-label": "Zoom in", text: "+", onclick: () => zoomBy(1.5) });
    const view = h("div", { class: "view", hidden: true },
      h("div", { class: "view__bar" },
        h("button", { type: "button", class: "view__btn", text: "‹ Gallery", onclick: () => close() }),
        title, count),
      artBox,
      h("button", { type: "button", class: "view__nav view__nav--prev", "aria-label": "Previous artwork", onclick: () => stepArt(-1) }, "‹"),
      h("button", { type: "button", class: "view__nav view__nav--next", "aria-label": "Next artwork", onclick: () => stepArt(1) }, "›"),
      h("div", { class: "view__foot" }, play,
        h("div", { class: "zoom", role: "group", "aria-label": "Zoom" }, zoomOut, zoomNow, zoomIn)));
    const screen = h("div", { class: "screen" },
      h("div", { class: "status" }, clock, h("span", { class: "status__right" }, "100%", h("span", { class: "battery" }, h("span")))),
      h("div", { class: "gallery" },
        h("div", { class: "gallery__bar" }, h("span", { class: "gallery__title", text: "Gallery" }), h("span", { class: "gallery__count", text: `${list.length} artworks` })),
        h("div", { class: "gallery__grid" }, tiles)),
      view);
    const el = h("div", { class: "device" }, h("span", { class: "device__glass", "aria-hidden": "true" }), h("span", { class: "device__cam", "aria-hidden": "true" }), screen,
      h("span", { class: "glare", "aria-hidden": "true" })); // the reflection runs over screen and border alike: it is all one sheet of glass
    // lean toward the cursor; the glare slides across the glass as it moves
    const lean = (x, y) => {
      el.style.setProperty("--tx", `${(0.5 - y) * 3.5}deg`);
      el.style.setProperty("--ty", `${(x - 0.5) * 4.5}deg`);
      el.style.setProperty("--gx", `${35 + x * 30}%`);
      el.style.setProperty("--gy", `${35 + y * 30}%`);
      // the aluminium edge shows on whichever side tips toward you
      el.style.setProperty("--ex", String(((x - 0.5) * -.6).toFixed(3)));
      el.style.setProperty("--ey", String((1 + (y - 0.5) * -.4).toFixed(3)));
    };
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || reduceMotion.matches || fingers.size || pencilOn) return; // it lies still while you drag a picture or draw
      const r = el.getBoundingClientRect();
      el.classList.add("is-leaning");
      lean((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    el.addEventListener("pointerleave", () => { el.classList.remove("is-leaning"); ["--tx", "--ty", "--gx", "--gy", "--ex", "--ey"].forEach((p) => el.style.removeProperty(p)); });

    let at = -1, playing = false;
    const motion = () => !reduceMotion.matches;
    const curve = "cubic-bezier(.2, .8, .2, 1)";
    // Every piece carries a clear layer the Apple Pencil draws on. It has the picture's own shape and
    // size, so the drawing stays with the picture as it zooms, moves and turns.
    const layers = [], tones = [], inks = [];
    function layer(i) {
      if (!layers[i]) {
        const ratio = list[i].ratio || 0.75, long = 2000;
        layers[i] = h("canvas", { class: "piece__ink", "aria-hidden": "true" });
        layers[i].width = Math.round(ratio > 1 ? long : long * ratio); layers[i].height = Math.round(ratio > 1 ? long / ratio : long);
      }
      return layers[i];
    }
    function piece(i) {
      const img = picture(list[i]);
      if (img.dataset.full) sharpen(img);
      const fitLayer = () => { // the picture's true shape, once known (never after something is drawn)
        const c = layer(i), n = img.naturalWidth && img.naturalHeight / img.naturalWidth;
        if (n && !marks.has(c) && Math.abs(c.height / c.width - n) > 0.001) c.height = Math.round(c.width * n);
      };
      img.addEventListener("load", fitLayer); fitLayer();
      return h("div", { class: "piece" }, img, layer(i));
    }
    // light over a dark place, dark over a light one
    function inkAt(i, u, v) {
      try {
        if (!tones[i]) {
          const img = artBox.querySelector("img"), c = document.createElement("canvas"); c.width = c.height = 48;
          const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 48, 48); tones[i] = g.getImageData(0, 0, 48, 48).data;
        }
        const k = (Math.min(47, Math.max(0, Math.floor(v * 48))) * 48 + Math.min(47, Math.max(0, Math.floor(u * 48)))) * 4, d = tones[i];
        return d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11 > 125 ? "#1d1e20" : "#f6f4ee";
      } catch { return "#f6f4ee"; }
    }
    function drawOnPiece(e) {
      const c = layer(at);
      // the picture sits inside its box at its own shape: find where, at the current zoom
      const place = () => { const b = c.getBoundingClientRect(), wide = Math.min(b.width, (b.height * c.width) / c.height); return { w: wide, x: b.left + (b.width - wide) / 2, y: b.top + (b.height - (wide * c.height) / c.width) / 2 }; };
      const p = place(), k = c.width / p.w;
      // judged where the first line starts; the rest of the drawing keeps that colour until it is wiped clean
      if (!marks.has(c)) inks[at] = inkAt(at, (e.clientX - p.x) / p.w, ((e.clientY - p.y) * k) / c.height);
      return startStroke(c, e, { k, colour: inks[at], pos: (ev) => [ev.clientX - p.x, ev.clientY - p.y, ev.pressure || 0.5] });
    }
    function show(i, dir = 0) {
      at = i;
      const left = artBox.lastElementChild ? artBox.lastElementChild.style.transform : ""; // where the last piece was when you left it
      const d = list[i];
      title.textContent = d.title;
      count.textContent = `${i + 1} / ${list.length}`;
      play.hidden = !d.video; playing = false; view.classList.remove("is-playing"); play.textContent = "Play timelapse";
      const art = piece(i);
      [...artBox.children].slice(0, -1).forEach((n) => n.remove()); // anything left from a quick double tap
      const old = artBox.lastElementChild;
      artBox.append(art);
      resetZoom(false);
      if (old && dir && motion()) {
        // slide a whole screen-width so a narrower piece never reveals the one behind it
        old.animate([{ transform: left || "none" }, { transform: `translateX(${-dir * 100}%) ${left}` }], { duration: 420, easing: curve }).onfinish = () => old.remove();
        art.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: "none" }], { duration: 420, easing: curve });
      } else if (old) old.remove();
      history.replaceState(null, "", `#/ipad/${i + 1}`);
      updateErase();
    }
    // the artwork grows out of its tile, and shrinks back into it
    function zoom(i, reverse, done) {
      const a = tiles[i].querySelector(".tile__art").getBoundingClientRect(), b = artBox.getBoundingClientRect();
      if (!motion() || !b.width) return done && done();
      const k = a.height / b.height; // portraits fill the screen's height, so scale evenly by height
      const from = { transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${k})`, opacity: 0.6 };
      const to = { transform: "none", opacity: 1 };
      artBox.animate(reverse ? [to, from] : [from, to], { duration: 420, easing: curve }).onfinish = () => done && done();
      view.animate([{ backgroundColor: "rgba(15,16,17,0)" }, { backgroundColor: "rgba(15,16,17,1)" }], { duration: 420, easing: curve, direction: reverse ? "reverse" : "normal" });
    }
    function open(i, { instant = false } = {}) {
      view.hidden = false;
      show(i);
      const full = () => { if (at >= 0) screen.classList.add("is-full"); }; // the gallery behind it is out of sight now
      if (instant) full(); else zoom(i, false, full);
    }
    function close() {
      if (at < 0) return;
      const i = at;
      screen.classList.remove("is-full");
      resetZoom();
      zoom(i, true, () => { view.hidden = true; artBox.replaceChildren(); });
      at = -1;
      updateErase();
      history.replaceState(null, "", "#/ipad");
      tiles[i].focus({ preventScroll: true });
    }
    function stepArt(d) {
      const n = at + d;
      if (at < 0 || n < 0 || n >= list.length) return false;
      show(n, d);
      return true;
    }
    play.addEventListener("click", () => {
      const d = list[at];
      resetZoom(false);
      playing = !playing;
      view.classList.toggle("is-playing", playing);
      artBox.replaceChildren(playing
        ? h("video", { src: d.video, controls: true, playsinline: true, autoplay: true, muted: true, "aria-label": `Timelapse of ${d.title}` })
        : piece(at));
      play.textContent = playing ? "Show finished piece" : "Play timelapse";
    });
    // Looking closer: scroll, pinch, double tap or the buttons zoom; dragging moves a zoomed piece about,
    // and at full view a sideways drag goes to the next one.
    const ZMAX = 4, fingers = new Map();
    let z = 1, x = 0, y = 0, hold = null, lastTap = null;
    function paint(smoothly) {
      const img = artBox.lastElementChild, pic = img && img.querySelector("img"); if (!img) return;
      // the picture's edge never comes further in than the edge of its space
      const W = artBox.clientWidth, H = artBox.clientHeight, ratio = pic && pic.naturalWidth ? pic.naturalWidth / pic.naturalHeight : 0.75, ih = Math.min(H, W / ratio), iw = ih * ratio;
      const mx = Math.max(0, (iw * z - W) / 2), my = Math.max(0, (ih * z - H) / 2);
      x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
      img.style.transition = smoothly && motion() ? `transform 280ms ${curve}` : "none";
      img.style.transform = z === 1 ? "" : `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${z.toFixed(4)})`;
      view.classList.toggle("is-zoomed", z > 1);
      zoomNow.textContent = `${Math.round(z * 100)}%`;
      zoomOut.disabled = z <= 1; zoomIn.disabled = z >= ZMAX;
    }
    const spot = (cx, cy) => { const r = artBox.getBoundingClientRect(), k = artBox.clientWidth / r.width || 1; return [(cx - r.left - r.width / 2) * k, (cy - r.top - r.height / 2) * k]; };
    function zoomTo(next, [px, py] = [0, 0], smoothly = true) { // whatever is under the point stays under it
      if (at < 0 || playing) return;
      next = Math.min(ZMAX, Math.max(1, next)); if (next < 1.02) next = 1;
      x = px - ((px - x) * next) / z; y = py - ((py - y) * next) / z; z = next;
      paint(smoothly);
    }
    const zoomBy = (f) => zoomTo(z * f);
    function resetZoom(smoothly = true) { z = 1; x = y = 0; paint(smoothly); }
    view.addEventListener("wheel", (e) => {
      if (playing) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode ? 30 : 1);
      zoomTo(z * Math.exp(-Math.max(-240, Math.min(240, d)) * (e.ctrlKey ? 0.01 : 0.0022)), spot(e.clientX, e.clientY), false);
    }, { passive: false });
    function grip() { // start again from wherever the fingers are now
      const p = [...fingers.values()];
      if (p.length === 2) hold = { pinch: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1, mid: spot((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2), z, x, y };
      else if (p.length === 1) hold = { from: p[0], x, y, swipe: z === 1, moved: hold ? true : false };
      else hold = null;
    }
    artBox.addEventListener("pointerdown", (e) => {
      if (playing || e.button || fingers.size > 1) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      try { artBox.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
      if (hold && hold.draw) hold.draw.cancel(); // a second finger means you wanted to pinch, not draw
      if (pencilOn && fingers.size === 1) { e.preventDefault(); hold = { draw: drawOnPiece(e) }; return; }
      grip(); artBox.classList.add("is-held");
    });
    artBox.addEventListener("pointermove", (e) => {
      if (!fingers.has(e.pointerId) || !hold) return;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (hold.draw) return hold.draw.move(e);
      const p = [...fingers.values()];
      if (hold.pinch) {
        const mid = spot((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2), next = Math.min(ZMAX, Math.max(1, (hold.z * Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])) / hold.pinch));
        x = mid[0] - ((hold.mid[0] - hold.x) * next) / hold.z; y = mid[1] - ((hold.mid[1] - hold.y) * next) / hold.z; z = next;
        return paint(false);
      }
      const dx = e.clientX - hold.from[0], dy = e.clientY - hold.from[1];
      if (Math.hypot(dx, dy) > 6) hold.moved = true;
      if (!hold.moved) return;
      if (!hold.swipe) { x = hold.x + dx; y = hold.y + dy; paint(false); }
      else if (!pencilOn && z === 1) { const img = artBox.lastElementChild; if (img) { img.style.transition = "none"; img.style.transform = `translateX(${dx * 0.6}px)`; } }
    });
    const letGo = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      const was = hold;
      if (was && was.draw) { was.draw.end(); hold = null; return; }
      if (fingers.size) return grip();
      hold = null; artBox.classList.remove("is-held");
      if (!was) return;
      const dx = was.from ? e.clientX - was.from[0] : 0;
      if (e.type === "pointerup" && was.swipe && was.moved && !pencilOn && Math.abs(dx) > 50 && stepArt(dx < 0 ? 1 : -1)) return;
      if (z < 1.02) resetZoom(); else paint(true);
      if (e.type !== "pointerup" || was.moved || was.pinch) return;
      const now = performance.now();
      if (lastTap && now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { lastTap = null; if (z > 1) resetZoom(); else zoomTo(2.5, spot(e.clientX, e.clientY)); }
      else lastTap = { t: now, x: e.clientX, y: e.clientY };
    };
    artBox.addEventListener("pointerup", letGo);
    artBox.addEventListener("pointercancel", letGo);
    addEventListener("resize", () => { if (at >= 0) paint(false); });
    return { el, open, close, stepArt, zoomBy, resetZoom, ink: () => (at >= 0 && !playing ? layer(at) : null), isOpen: () => at >= 0 };
  }

  const PICTURES = new URLSearchParams(location.search).get("pictures") || D.projectPictures || "left";
  add("projects", "projects", "Projects", h("section", {},
    h("div", { class: "page__inner" },
      write("Things I've built"),
      h("p", { class: "lede", text: "When I'm not drawing, I build with machine learning and language models. A few things I've made." }),
      h("ul", { class: `plist plist--${PICTURES}` }, D.projects.map((p) => {
        const code = p.links.find((l) => l.label === "Code"), live = p.links.find((l) => l.label === "Live site") || p.links[0];
        const stars = code && A.stars[code.href.split("/").pop()];
        return h("li", { class: "project" },
          h("span", { class: "project__year", text: p.year }),
          h("h3", { text: p.title }),
          p.image && h("a", { class: "snap", href: live.href, tabindex: "-1", "aria-hidden": "true" }, tape(p.title, 1, "snap__tape"),
            h("img", { "data-full": p.image, alt: "", decoding: "async", draggable: "false" })),
          h("div", { class: "project__text" },
            h("p", { text: p.summary }),
            h("div", { class: "project__meta" },
              h("span", { class: "project__stack", text: p.stack.join(", ") }),
              stars && h("span", { class: "project__stack", text: `${stars} stars on GitHub` }),
              h("span", { class: "project__links" }, p.links.map((l) => h("a", { href: l.href, text: l.label }))))));
      })))));

  // the newest drawing (when one has arrived from Pinterest) and the newest project
  const newest = [...A.paper.map((d, i) => ({ d, to: `sketchbook/${i + 1}` })), ...A.ipad.map((d, i) => ({ d, to: `ipad/${i + 1}` }))].sort((a, b) => b.d.added.localeCompare(a.d.added))[0];
  const month = (iso) => new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  add("about", "about", "About", h("section", {},
    h("div", { class: "page__inner" },
      write("About me"),
      h("div", { class: "about" },
        h("div", { class: "about__text" },
          D.about.map((t) => h("p", { text: t })),
          h("a", { class: "about__mail", href: `mailto:${D.email}`, text: D.email }),
          h("ul", { class: "about__links" }, D.links.map((l) => h("li", {}, h("a", { href: l.href, text: l.label }))))),
        D.photo && h("div", { class: "snap about__photo" }, tape(D.photo, 1, "snap__tape"), h("img", { "data-full": D.photo, alt: `${D.name}, smiling, in glasses`, width: 800, height: 800, draggable: "false" })),
        h("dl", {},
          h("div", {}, h("dt", { text: "Lately" }),
            newest && h("dd", {}, "Drawing: ", h("a", { href: `#/${newest.to}`, text: newest.d.title === "Untitled" ? "a new piece" : newest.d.title }), `, ${month(newest.d.added)}`),
            h("dd", {}, "Project: ", h("a", { href: "#/projects", text: D.projects[0].title }), `, ${D.projects[0].year}`)),
          Object.entries(D.tools).map(([k, line]) => h("div", {}, h("dt", { text: k }), h("dd", { text: line }))))))));

  pages.forEach((p, i) => { if (i) p.el.append(h("span", { class: "page__no", "aria-hidden": "true", text: i + 1 })); });

  const sections = [["cover", "Cover"], ["sketchbook", "Sketchbook"], ["ipad", "iPad"], ["projects", "Projects"], ["about", "About"]];
  const tabs = sections.map(([id, label]) => h("a", { href: `#/${id}`, text: label, onclick: (e) => { e.preventDefault(); go(id, { focus: true }); } }));
  tabsNav.append(...tabs);

  /* ======================================================
     The page curl.
     P is where the bottom-right corner of the turning page is.
     The fold is the perpendicular bisector of P and the corner's
     resting point C. Everything past the fold is cut from the page
     and drawn again, mirrored, as the back of the paper (the flap).
     ====================================================== */
  let cur = -1, turn = null, raf = 0, coverWritten = false;
  const size = () => [stage.clientWidth, stage.clientHeight];
  // Where the corner rests: paper pages sit with the same small fold as the dog-ear drawn
  // by drawDog(), so the peel starts and ends exactly on it.
  let DOG = 72;
  const rest = () => { const [W, H] = size(); return turn && turn.hard ? [W, H] : [W - DOG, H - DOG]; };

  function halfPlane(poly, M, n, sign) {
    const side = (p) => ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]) * sign;
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) { const t = sa / (sa - sb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const polygon = (pts) => pts.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;

  function constrain([x, y], W, H) {
    // paper can't stretch: the corner stays within reach of the spine
    let d = Math.hypot(x, y - H);
    if (d > W) { x = (x / d) * W; y = H + ((y - H) / d) * W; }
    const diag = Math.hypot(W, H); d = Math.hypot(x, y);
    if (d > diag) { x = (x / d) * diag; y = (y / d) * diag; }
    return [x, y];
  }

  const Lf0 = (n, W, H) => (W / 2) * n[0] + (H / 2) * n[1]; // the page's middle, along n

  // Work out a fold for a corner lifted to P: what is left of the page (its edges run
  // straight to the crease, just eased where they meet it), the back of the paper lying on it, and the shading for both.
  const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const PAD = 40, ROOM = 240; // as in styles.css
  // how far the page is off the book: a little as soon as it is touched, not at all once it comes down on the left
  const held = (P, W, H) => { const l = Math.hypot(W - P[0], H - P[1]), from = DOG * 1.72; return (0.2 + 0.8 * smooth(l, from, from + W * 0.24)) * (1 - smooth(l / W, 1.3, 1.93)); };
  // The resting curl grows into the lifted page over the first stretch of a pull: 0 is the curl, 1 the page in hand.
  const grown = (P, W, H, b) => {
    const dx = W - P[0], dy = H - P[1], len = Math.hypot(dx, dy) || 1, n = [dx / len, dy / len], k = b ? W * n[0] + H * n[1] - b.len + b.crest : 0;
    if (!b || n[0] < 0.02 || n[1] < 0.02) return 1;
    const room = Math.min((k - W * n[0]) / n[1] / H, (k - H * n[1]) / n[0] / W); // the curl is only for a fold that cuts off the corner itself
    return 1 - (1 - smooth(len / (DOG * Math.SQRT2), 1.01, 2.5)) * smooth(room, 0.03, 0.3);
  };
  // Seen from above: a point `z` off the book. As [x, y, w], to be divided by w.
  const above = (W, H) => { const eye = Math.max(W, H) * 2.7; return (x, y, z) => { const up = z / eye; return [x - (W / 2) * up, y - (H / 2) * up, 1 - up]; }; };
  const flatten = (q) => [q[0] / q[2], q[1] / q[2]];
  // A held page is one curve from the wire to the corner, bending more and more towards your fingers. The paper is
  // `long` from where it leaves the book to its corner, has turned by `turn` there, and the corner comes to lie `len` in.
  function bow(len, long, turn) {
    const N = 64, X = [], U = new Array(N + 1), Z = new Array(N + 1);
    for (let i = 0; i <= N; i++) X.push((i / N) ** 1.6);
    const draw = (p) => { U[0] = Z[0] = 0; for (let i = 1; i <= N; i++) { const d = X[i] - X[i - 1], a = turn * Math.pow(X[i] - d / 2, p); U[i] = U[i - 1] + Math.cos(a) * d; Z[i] = Z[i - 1] + Math.sin(a) * d; } return 1 - U[N]; };
    let lo = Math.log(0.004), hi = Math.log(40);
    for (let i = 0; i < 17; i++) { const q = (lo + hi) / 2; if (draw(Math.exp(q)) * long > len) lo = q; else hi = q; }
    const p = Math.exp((lo + hi) / 2); draw(p);
    const look = (A, s) => { const x = s / long, q = Math.min(N - 1e-6, N * Math.pow(x, 1 / 1.6)), i = Math.floor(q), t = (x - X[i]) / (X[i + 1] - X[i]); return (A[i] + (A[i + 1] - A[i]) * t) * long; };
    const across = (s) => s <= 0 ? s : s >= long ? U[N] * long + Math.cos(turn) * (s - long) : look(U, s), high = (s) => s <= 0 ? 0 : s >= long ? Z[N] * long + Math.sin(turn) * (s - long) : look(Z, s);
    const when = (a) => long * Math.pow(a / turn, 1 / p); // how far along it has turned by `a`
    return { len: long, crest: when(Math.PI / 2), out: across(when(Math.PI / 2)), across, high, when };
  }
  function bowFor(P, W, H) {
    const want = held(P, W, H); if (want <= 0.004) return null;
    const dx = W - P[0], dy = H - P[1], len = Math.hypot(dx, dy), n = [dx / len, dy / len], full = W * n[0] + H * n[1] - Math.max(0, H * n[1]);
    for (let lift = want; lift > 0.004; lift *= 0.85) { // as high as the paper is long enough for
      const long = len / 2 + Math.max(0, full - len / 2) * lift, turn = Math.PI - 0.62 * lift;
      if (long * (1 - Math.cos(turn)) > len * 1.004) { const b = bow(len, long, turn); b.lift = lift; return b; }
    }
    return null;
  }
  // Where the corner has to be on the sheet for it to be seen at P.
  function seat(P, W, H) {
    const see = above(W, H), reach = W * (1 - 0.1 * held(P, W, H)), dg = Math.hypot(W, H);
    let q = P, b = null, grow = 1;
    for (let i = 0; i < 9; i++) {
      b = bowFor(q, W, H); grow = grown(q, W, H, b); if (i === 8 || !b) break;
      if (grow < 0.001) { b = null; q = P; break; }
      const s = flatten(see(q[0], q[1], b.high(b.len) * grow));
      if (Math.hypot(P[0] - s[0], P[1] - s[1]) < 0.3) break; // near enough
      q = [q[0] + (P[0] - s[0]) * 0.8, q[1] + (P[1] - s[1]) * 0.8];
      const d = Math.hypot(q[0], q[1] - H); if (d > reach) q = [q[0] * reach / d, H + (q[1] - H) * reach / d]; // held up off the book, it reaches less far across
      const e = Math.hypot(q[0], q[1]); if (e > dg) q = [q[0] * dg / e, q[1] * dg / e];
    }
    return { at: q, bow: b, grow };
  }

  function fold(P, W, H, roomy) { // roomy: { bow, grow } from seat(), for the page in hand
    const dx = W - P[0], dy = H - P[1], len = Math.hypot(dx, dy);
    if (len < 0.5) return null;
    const n = [dx / len, dy / len], M = [(W + P[0]) / 2, (H + P[1]) / 2], k = M[0] * n[0] + M[1] * n[1];
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const mirror = (p) => { const d = 2 * (k - p[0] * n[0] - p[1] * n[1]); return [p[0] + d * n[0], p[1] + d * n[1]]; };
    // at rest the corner is a soft curl, the page's edges rolling round into it; pulled, they run straight to the crease
    const curl = roomy ? 1 - roomy.grow : 1 - smooth(len / (DOG * Math.SQRT2), 1.1, 1.7), full = roomy ? 1 : curl;
    const soften = (poly, hit, reach) => {
      const out = [];
      poly.forEach((v, i) => {
        if (!hit(v)) return out.push(v);
        const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
        const la = Math.hypot(a[0] - v[0], a[1] - v[1]) || 1, lb = Math.hypot(b[0] - v[0], b[1] - v[1]) || 1;
        const far = (q, l) => Math.min(reach, l * 0.3) / l, ra = far(a, la), rb = far(b, lb);
        const s = [v[0] + (a[0] - v[0]) * ra, v[1] + (a[1] - v[1]) * ra], e = [v[0] + (b[0] - v[0]) * rb, v[1] + (b[1] - v[1]) * rb];
        for (let j = 0; j <= 10; j++) { const t = j / 10, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * v[0] + t * t * e[0], u * u * s[1] + 2 * u * t * v[1] + t * t * e[1]]); }
      });
      return out;
    };
    const onCrease = (v) => Math.abs((v[0] - M[0]) * n[0] + (v[1] - M[1]) * n[1]) < 0.01;
    // both sides of the sheet are eased alike at the crease's ends; the back is never trimmed to the page, as it may reach out past the book
    const ease = Math.min(12, len * 0.14) * (1 - smooth(len / W, 0.6, 1.1));
    let keep = soften(halfPlane(rect, M, n, -1), onCrease, ease);
    let back = soften(soften(halfPlane(rect, M, n, 1), onCrease, ease), (v) => v[0] === W && v[1] === H, 7).map(mirror);
    let kS = k, kM = k, lift = 0, shadow = "none", front = "none"; // the crease as seen, and where it is on the paper
    let matrix = `matrix(${1 - 2 * n[0] * n[0]},${-2 * n[0] * n[1]},${-2 * n[0] * n[1]},${1 - 2 * n[1] * n[1]},${2 * k * n[0]},${2 * k * n[1]})`;
    const see = above(W, H), low = (p) => see(p[0], p[1], 0), b = roomy && roomy.bow;
    let hang = (p) => low(mirror(p)), rest3 = low, curve = null, lit = null; // from the sheet's back, and its front, to what is seen; its bent outline; its light
    let body = null, cover = null, chains = null; // the front's outline as seen, and its shadow
    if (b) {
      const c = W * n[0] + H * n[1] - b.len, t = [-n[1], n[0]]; // c: where the curve leaves the book
      const u0 = b.across(b.len);
      lift = b.lift; kM = c + b.crest; kS = c + b.out;
      const O = [n[0] * kM, n[1] * kM];
      const split = (poly) => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], m = Math.min(70, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 13)) || 1; return Array.from({ length: m }, (_, j) => [p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m]); });
      const put = (u, v) => [P[0] + n[0] * (u - u0) + t[0] * v, P[1] + n[1] * (u - u0) + t[1] * v];
      const on = (p) => [p[0] * n[0] + p[1] * n[1] - c, (p[0] - W) * t[0] + (p[1] - H) * t[1]];
      const bend = (p) => { const [s, v] = on(p); if (s <= 0) return [p[0], p[1], 0]; const q = put(b.across(s), v); return [q[0], q[1], b.high(s)]; };
      const sheet = split(soften(halfPlane(rect, O, n, 1), (v) => v[0] === W && v[1] === H, 7)).map(bend);
      const faceOf = split(halfPlane(rect, O, n, -1)).map(bend);
      curve = sheet.map((q) => flatten(see(...q)));
      body = faceOf.map((q) => flatten(see(...q)));
      // what it shades below: the same outlines, slipping further away the higher they are (drawn on a sheet three pages wide and high)
      shadow = polygon(sheet.map((q) => { const s = flatten(see(q[0], q[1], q[2] * 0.4)); return [W + s[0] - q[2] * 0.12, H + s[1] + q[2] * 0.2]; }));
      if (curl > 0) { // the same outlines edge by edge, to grow out of the curl's
        const ay = (kM - W * n[0]) / n[1], bx = (kM - H * n[1]) / n[0], r = 7 * (1 - curl), seen = (p) => flatten(see(...bend(p)));
        const tipOf = (from, to) => Array.from({ length: 6 }, (_, j) => { const x = (from + ((to - from) * j) / 5), u = 1 - x; return [W - r * x * x, H - r * u * u]; });
        const edge = (a, b, m) => Array.from({ length: m + 1 }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]);
        chains = [edge([W, 0], [W, ay], 60), edge([bx, H], [0, H], 60), [...edge([W, ay], [W, H - r], 40), ...tipOf(0, 0.5)], [...tipOf(0.5, 1), ...edge([W - r, H], [bx, H], 40)], edge([0, 0], [W, 0], 60)].map((e) => e.map(seen));
      }
      cover = faceOf.map((q) => [q[0] - q[2] * 0.1, q[1] + q[2] * 0.18]);
      // the drawing on the back shows through, leaning up with it
      const T = b.len - b.crest, c1 = (u0 - b.out) / T, z0 = b.high(b.crest), rise = (b.high(b.len) - z0) / T;
      hang = (p) => { const [s, v] = on(p), d = s - b.crest, q = put(b.out + c1 * d, v); return see(q[0], q[1], z0 + rise * d); };
      // and the one on the front follows the curve as closely as a flat picture can, fixed along the wire
      let xx = 0, ax = 0, ay = 0, az = 0;
      for (let i = 1; i <= 9; i++) for (let j = 0; j <= 8; j++) { const p = [W * i / 9, H * j / 8]; const m = Math.min(1, (b.crest - on(p)[0]) / (W * 0.2)) * p[0]; if (m <= 0) continue; const q = bend(p); xx += m * p[0]; ax += m * q[0]; ay += m * (q[1] - p[1]); az += m * q[2]; } // points fade out as they pass over the top
      if (xx) { ax /= xx; ay /= xx; az /= xx; rest3 = (p) => see(p[0] * ax, p[1] + p[0] * ay, p[0] * az); }
      // light: it brightens as it leaves the book and darkens as it turns away
      const mid = Lf0(n, W, H), Lf = 3 * (Math.abs(W * n[0]) + Math.abs(H * n[1]));
      lit = (a) => { const s = b.when(a), k = c + b.across(s), g = flatten(see(W / 2 + n[0] * (k - mid), H / 2 + n[1] * (k - mid), b.high(s))); return ((g[0] * n[0] + g[1] * n[1] - mid) / Lf + 0.5) * 100; };
      const ink = (a) => `rgba(92,82,64,${(a * lift).toFixed(3)})`, sun = (a) => `rgba(255,254,248,${(a * lift).toFixed(3)})`;
      front = `linear-gradient(${(Math.atan2(n[0], -n[1]) * 180) / Math.PI}deg, ${sun(0)} ${lit(0.01)}%, ${sun(0.12)} ${lit(0.25)}%, ${sun(0.34)} ${lit(0.62)}%, ${ink(0.02)} ${lit(1)}%, ${ink(0.17)} ${lit(1.32)}%, ${ink(0.34)} ${lit(Math.PI / 2)}%)`;
    }
    let roll0 = 0; // how far the roll stands in from the crease
    if (curl > 0 && n[0] > 0.05 && n[1] > 0.05 && k > W * n[0] && k > H * n[1]) { // only while the crease cuts off the corner itself
      const A = [W, (k - W * n[0]) / n[1]], B = [(k - H * n[1]) / n[0], H];
      const round = (V, edge) => { // the page's edge turns late and tightly, then runs level into the lifted tip; past the point nearest the crease, the fold shows beneath it
        const d = Math.hypot(P[0] - V[0], P[1] - V[1]) || 1, to = [(P[0] - V[0]) / d, (P[1] - V[1]) / d];
        const a = Math.min(DOG * 0.9 * full + 5, (edge[0] ? V[0] : V[1]) * 0.8), b = 3 + (d - 3) * full, ha = 0.26 - 0.2 * full, hb = 0.26 - 0.06 * full;
        const out = (t) => a * (1 - t) ** 2 * (1 - t + 3 * t * ha), into = (t) => b * t * t * (t + 3 * (1 - t) * hb);
        const near = (t) => out(t) * (edge[0] * n[0] + edge[1] * n[1]) + into(t) * (to[0] * n[0] + to[1] * n[1]);
        let T = 0; for (let t = 0; t <= 1; t += 0.02) if (near(t) > near(T)) T = t;
        T += 0.11 * full; // the fold comes out from under the edge a little after its roundest point
        const at = (t) => { const p = out(t), q = into(t); return [V[0] + edge[0] * p + to[0] * q, V[1] + edge[1] * p + to[1] * q]; };
        const run = (from, till) => Array.from({ length: 17 }, (_, j) => at(from + ((till - from) * j) / 16));
        return { front: run(0, T), tip: run(T, 1) };
      };
      const ra = round(A, [0, -1]), rb = round(B, [-1, 0]), e = ra.front[16];
      keep = [[0, 0], [W, 0], ...ra.front, ...rb.front.slice().reverse(), [0, H]];
      back = [...ra.tip, P, ...rb.tip.slice().reverse()];
      if (chains) {
        const even = (line, m) => { const d = [0]; for (let i = 1; i < line.length; i++) d.push(d[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); let i = 1; return Array.from({ length: m + 1 }, (_, j) => { const x = (d[d.length - 1] * j) / m; while (i < d.length - 1 && d[i] < x) i++; const t = Math.min(1, (x - d[i - 1]) / (d[i] - d[i - 1] || 1)); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; }); };
        const from = [[[W, 0], ...ra.front], [...rb.front.slice().reverse(), [0, H]], ra.tip, rb.tip.slice().reverse(), [[0, 0], [W, 0]]].map((e) => even(e, 70));
        const now = chains.map((e, i) => even(e, 70).map((p, j) => [from[i][j][0] + (p[0] - from[i][j][0]) * roomy.grow, from[i][j][1] + (p[1] - from[i][j][1]) * roomy.grow]));
        body = [...now[4], ...now[0], ...now[1]]; curve = [...now[2], ...now[3]];
      }
      roll0 = -((e[0] - M[0]) * n[0] + (e[1] - M[1]) * n[1]);
    }
    // the page in hand: its front and its back each as a flat picture, cut to the bent outline
    let face = "", local = mirror, ground = "none", outline = "none";
    if (roomy) {
      const warp = (f) => { const o = f([0, 0]), x = f([1, 0]).map((e, i) => e - o[i]), y = f([0, 1]).map((e, i) => e - o[i]); return { o, x, y, css: `matrix3d(${[x[0], x[1], 0, x[2], y[0], y[1], 0, y[2], 0, 0, 1, 0, o[0], o[1], 0, o[2]].map((e) => e.toFixed(9)).join(",")})` }; };
      const unwarp = (h) => (q) => { // the point of the sheet seen at q
        const a = h.x[0] - q[0] * h.x[2], bb = h.y[0] - q[0] * h.y[2], e = q[0] * h.o[2] - h.o[0], d = h.x[1] - q[1] * h.x[2], f = h.y[1] - q[1] * h.y[2], g = q[1] * h.o[2] - h.o[1], det = a * f - bb * d || 1e-9;
        return [(e * f - bb * g) / det, (a * g - e * d) / det];
      };
      const g = roomy.grow, part = (flat, held) => (p) => { const a = flat(p), c = held(p); return a.map((e, i) => e + (c[i] - e) * g); };
      const h = warp(part((p) => low(mirror(p)), hang)), hf = warp(part(low, rest3)); matrix = h.css; face = hf.css;
      if (curve) { back = curve; local = unwarp(h); }
      else { body = keep.map((p) => flatten(low(p))); cover = keep; }
      const mid0 = Lf0(n, W, H), on0 = flatten(see(W / 2 + n[0] * (kS - mid0), H / 2 + n[1] * (kS - mid0), b ? b.high(b.crest) : 0));
      kS = k + (on0[0] * n[0] + on0[1] * n[1] - k) * g; kM = k + (kM - k) * g; roll0 *= 1 - g; lift *= g;
      const wide = (p) => [p[0] + W, p[1] + H];
      ground = polygon(cover.map(wide)); outline = polygon(body.map(wide));
      if (curve) keep = body.map(unwarp(hf));
    }
    const ang = (Math.atan2(n[0], -n[1]) * 180) / Math.PI, L = Math.abs(W * n[0]) + Math.abs(H * n[1]);
    const f = ((kS - Lf0(n, W, H) + roll0) / L + 0.5) * 100, g = f - (200 * roll0) / L, s = Math.min(15, 2.2 + (len / W) * 14) * (1 + 0.9 * lift);
    const e = 1 - 0.6 * smooth(len / W, 1.5, 2); // the roll flattens out as the page comes to lie on the left
    const tip = ((len / 2 - roll0) / L) * 100; // where the lifted corner's tip falls in the shading
    // the back is drawn on a sheet PAD px larger than the page, as the curl shows a little of it past the page's own edge
    const room = Math.abs(n[0]) + Math.abs(n[1]), Lp = L + (roomy ? 2 * ROOM : PAD) * room, q = L / Lp, mid = Lf0(n, W, H) + (roomy ? 0 : (PAD / 2) * (n[0] + n[1]));
    const fp = ((kM - mid + roll0) / Lp + 0.5) * 100, tp = tip * q, sp = s * q;
    const mix = (a, b) => a + (b - a) * curl, dusk = roomy ? 1 - roomy.grow ** 2.2 : curl, flat = 1 - dusk, far = g + ((len / 2 + roll0) / L) * 100; // far: the bare corner of the page below
    const ink = (a) => `rgba(104,94,72,${(a * dusk).toFixed(3)})`; // dusk: the curl's shade, which outlasts its shape so the tip stands out from the page
    const bridge = (a, b) => `polygon(evenodd, ${[...a, a[0], ...b, b[0]].map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;
    return {
      curl, keep: polygon(keep), back: polygon(back.map(local).map((p) => roomy ? [p[0] + ROOM, p[1] + ROOM] : p)), lift, shadow, front, face, ground, outline, grow: roomy ? roomy.grow : 0,
      under: keep.length > 2 ? bridge(rect, keep) : "none",
      matrix,
      // the back of the curl: a lit edge at the fold, shade under the roll, light again at the tip
      roll: `linear-gradient(${ang}deg, ${ink(0.22)} ${fp}%, ${ink(0.36)} ${fp + tp * 0.08}%, ${ink(0.38)} ${fp + tp * 0.38}%, ${ink(0.46)} ${fp + tp * 0.55}%, ${ink(0.2)} ${fp + tp * 0.82}%, ${ink(0.16)} ${fp + tp}%), linear-gradient(${ang}deg, transparent ${fp - 1}%, rgba(96,88,74,${0.36 * e * flat}) ${fp}%, rgba(100,92,78,${0.2 * e * flat}) ${fp + sp * 0.35}%, rgba(110,102,88,${0.08 * e * flat}) ${fp + sp * 0.8}%, rgba(255,254,249,${0.4 * e * flat}) ${fp + sp * 1.25}%, rgba(255,254,249,${0.1 * e * flat}) ${fp + sp * 2.2}%, rgba(110,102,88,${0.05 * flat}) 100%)`,
      cast: `linear-gradient(${ang}deg, transparent ${g - s * mix(0.6, 1.6)}%, rgba(${mix(62, 84)},${mix(54, 74)},${mix(42, 54)},${mix(0.4, 0.46)}) ${g}%, rgba(${mix(62, 84)},${mix(54, 74)},${mix(42, 54)},${mix(0.2, 0.36)}) ${mix(g + s * 0.55, g + (far - g) * 0.5)}%, rgba(62,54,42,${mix(0.05, 0.14)}) ${mix(g + s * 1.3, far)}%, transparent ${mix(g + s * 2, far + s * 2)}%)`,
    };
  }

  /* ---------- pages already turned ----------
     Each sheet keeps its own resting place on the left: never quite square with the one below,
     and with its drawing showing faintly through the back. The page being turned comes down into
     exactly that place, so nothing changes at the moment it lands. */
  let lying = null, pileTop = 0;
  const pose = (k) => ({ y: ((k * 5) % 9) - 4, r: (((k * 7) % 11) - 5) * 0.06 });
  function ghost(k) {
    const el = pages[k] && pages[k].el, frame = el && el.querySelector(".frame"), img = frame && frame.querySelector("img");
    if (!img) return null;
    const shown = el.style.display; el.style.display = "block"; // hidden pages have no layout to measure
    let x = 0, y = 0; for (let n = frame; n && n !== el; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
    const box = `left:${x}px;top:${y}px;width:${frame.offsetWidth}px;height:${frame.offsetHeight}px`;
    el.style.display = shown;
    // the print, its border and its tape, all pressed faintly through the paper
    return h("div", { class: "ghost frame--paper", style: box },
      [...frame.querySelectorAll(".tape")].map((t) => t.cloneNode()),
      h("img", { src: stored(img.dataset.thumb) || img.getAttribute("src"), alt: "", draggable: "false" }));
  }
  // the pile with page `top` uppermost, on the left and on the inside of the cover that carries it
  function layPile(top) {
    pileTop = top;
    for (const [box, inCover] of [[$(".turned"), false], [$(".cover__sheets"), true]]) {
      const sheets = [];
      for (let k = Math.max(1, top - 5); k <= top; k++) {
        const p = pose(k);
        sheets.push(h("div", { class: "sheet", style: `transform:translateY(${p.y}px) rotate(${inCover ? -p.r : p.r}deg)` },
          h("div", { class: "sheet__paper", style: `clip-path:${lying.clip};background-image:${lying.bg};${inCover ? "" : `transform:${lying.matrix}`}` }, k === top && ghost(k))));
      }
      box.replaceChildren(...sheets);
    }
  }

  // The resting corner: the same fold, small, on the page you're on. Also works out how a
  // page lies once it is folded all the way over.
  function drawDog() {
    const [W, H] = size(); if (!W) return;
    DOG = Math.round(Math.min(120, Math.max(46, W * 0.1)));
    const f = fold([W - DOG, H - DOG], W, H), over = fold([-W, H], W, H), set = (el, o) => Object.assign(el.style, o);
    set($(".dog__under"), { clipPath: f.under, backgroundImage: `${f.cast}, var(--paper)` });
    set($(".dog__flap"), { clipPath: f.back, transform: f.matrix, backgroundImage: `${f.roll}, var(--paper)` });
    lying = { clip: over.back, matrix: over.matrix, bg: `${over.roll}, var(--paper)` };
  }

  // The cover is board, not paper: it swings on its hinge instead of curling.
  // The folded corner belongs to whichever paper page lies underneath: it stays visible through
  // a turn (the page being turned draws its own fold), and the cover and last page have none.
  const hasDog = (i) => i >= 0 && i < pages.length - 1 && pages[i].id !== "cover" && !(deskMode && pages[i].id === "ipad");
  const setDog = (show) => book.classList.toggle("dog-hidden", !show);

  function renderHard(P, W) {
    turn.P = P;
    const t = Math.min(1, Math.max(0, (W - P[0]) / (2 * W))), a = -180 * t, rad = (-a * Math.PI) / 180;
    const el = turn.top;
    el.style.transform = `perspective(${Math.round(W * 5)}px) rotateY(${a}deg)`;
    // shade the board as it tilts away from the light (an overlay: a filter would flatten its 3D edges)
    const dim = (Math.sin(rad) * 0.38).toFixed(3);
    el.querySelector(".cover__shade").style.opacity = a < -90 ? "0" : dim;
    el.querySelector(".cover__dusk").style.opacity = dim;
    book.classList.toggle("is-open", a < -150); // it comes to rest beside the pages, lining up
    el.classList.toggle("flipped", a < -90);
    setDog(a < -70 && hasDog(turn.underIdx)); // shows once the cover has swung clear of the corner
    shade.style.clipPath = "";
    // the same shadow all the way, only faded and stretched, so nothing is redrawn while it swings
    if (!shade.classList.contains("is-hard")) { shade.classList.add("is-hard"); shade.style.backgroundImage = ""; }
    shade.style.opacity = (0.5 * Math.min(1, t * 6) * (1 - t)).toFixed(3);
    shade.style.transform = `scaleX(${(0.25 + 0.6 * (1 - t)).toFixed(3)})`;
  }

  function render(P) {
    if (!turn) return;
    const [W, H] = size();
    if (turn.hard) return renderHard(P, W);
    P = constrain(P, W, H);
    turn.P = P;
    // the next page's folded corner only shows once the turning page is well clear of the corner;
    // while you're hovering or dragging, the lifted page carries the only fold
    setDog(hasDog(turn.underIdx) && !turn.peek && !drag && P[0] < W * 0.4);
    const s0 = seat(P, W, H), f = fold(s0.at, W, H, s0);
    // coming down on the left it slides along the wire into its own resting place, and its shadow closes up
    const t = (W - P[0]) / W, down = smooth(t, 1.7, 2), at = pose(turn.sheet), wrap = flap.parentElement;
    wrap.style.transform = `translate(calc(var(--u) * ${(-smooth(t, 1.92, 2)).toFixed(3)}), ${(at.y * down).toFixed(2)}px) rotate(${(at.r * down).toFixed(3)}deg)`;
    wrap.style.setProperty("--lift", (1 - down).toFixed(3));
    shade.style.opacity = (1 - down).toFixed(3);
    // in the air the page passes over the wire; as it lies down the loops come through its holes
    const through = 100 * smooth(t, 1.9, 1.995);
    wireFront.style.clipPath = `inset(0 0 0 ${(100 - through).toFixed(1)}%)`;
    spiral.style.clipPath = through ? `inset(0 ${through.toFixed(1)}% 0 0)` : "";
    if (!f) { turn.top.style.clipPath = turn.top.style.transform = ""; flap.style.clipPath = shade.style.clipPath = polygon([]); bendSheet.style.opacity = bendFront.style.opacity = bendShade.style.opacity = bendGround.style.opacity = "0"; return; }
    turn.top.style.clipPath = f.keep; bendSheet.style.clipPath = bendFront.style.clipPath = f.outline;
    turn.top.style.transform = f.face;
    wrap.style.setProperty("--shade", (0.38 * Math.min(1, (1 - f.curl) * 2.4)).toFixed(3)); // the resting curl casts nothing on its own page
    flap.style.clipPath = f.back; flap.style.transform = f.matrix; flap.style.backgroundImage = `${f.roll}, var(--paper)`;
    shade.style.clipPath = ""; shade.style.backgroundImage = f.cast; // it lies under the page in hand
    bendSheet.style.opacity = "1"; bendFront.style.opacity = f.grow.toFixed(3); bendFront.style.backgroundImage = f.front;
    bendShade.style.opacity = f.lift.toFixed(3); if (f.lift) bendShade.firstChild.style.clipPath = f.shadow;
    bendGround.style.opacity = f.lift.toFixed(3); bendGround.firstChild.style.clipPath = f.ground;
    }

  // Prepare a turn from the current page to page `to`.
  function begin(to) {
    stop();
    const forward = to > cur;
    const top = pages[forward ? cur : to].el, under = pages[forward ? to : cur].el;
    pages.forEach((p) => p.el.classList.remove("is-current", "is-under", "is-top"));
    top.classList.add("is-top"); under.classList.add("is-under");
    if (forward) under.scrollTop = 0; // a page you turn to starts at its top
    book.classList.add("turning");
    const underIdx = pages.findIndex((p) => p.el === under);
    const sheet = forward ? cur : to; // the page that moves
    if (!forward && sheet > 0) layPile(sheet - 1); // it is lifted off the pile
    flap.firstElementChild.replaceChildren(...[ghost(sheet)].filter(Boolean));
    turn = { to, forward, top, under, underIdx, sheet, P: null, hard: top.classList.contains("page--cover") };
    book.classList.toggle("hard", turn.hard);
    // sheets that stay on the left during this turn; closing the cover carries them along
    book.classList.toggle("has-turned", turn.hard ? Math.max(cur, to) > 1 : Math.min(cur, to) > 1);
    if (turn.hard && forward) layPile(to - 1);
    const [W, H] = size();
    render(forward ? rest() : [-W, H]);
  }

  function finish(landed) {
    stop();
    drag = null;
    if (!turn) return;
    const { to, top, under, sheet, forward, hard } = turn;
    top.style.clipPath = top.style.transform = top.style.filter = top.style.opacity = "";
    const coverShade = top.querySelector(".cover__shade"); if (coverShade) coverShade.style.opacity = "0";
    top.classList.remove("flipped");
    book.classList.remove("hard");
    [top, under].forEach((el) => el.classList.remove("is-top", "is-under"));
    book.classList.remove("turning");
    wireFront.style.clipPath = "inset(0 0 0 100%)";
    spiral.style.clipPath = "";
    shade.style.opacity = shade.style.transform = ""; shade.classList.remove("is-hard");
    turn = null;
    if (landed && forward && !hard) layPile(sheet); // it stays where it came down
    else if (!landed && !forward) layPile(cur - 1);
    land(landed ? to : cur);
  }

  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function animate(from, to, ms, lift, done) {
    stop();
    if (reduceMotion.matches) ms = Math.min(ms, 220);
    const t0 = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / ms), e = ease(t);
      render([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - Math.sin(Math.PI * e) * lift]);
      if (t < 1) raf = requestAnimationFrame(tick); else { raf = 0; done && done(); }
    };
    raf = requestAnimationFrame(tick);
  }

  // Turn to a page with the full animation.
  function go(target, { focus = false, then = null, onTheWay = false } = {}) {
    const to = typeof target === "number" ? target : Math.max(0, indexOf(target));
    if (to < 0 || to >= pages.length) return;
    if (turn) finish(true);
    if (to === cur) return;
    if (cur < 0) return land(to);
    if (deskMode) {
      const ipadAt = indexOf("ipad");
      passing = onTheWay || to === ipadAt || (cur === ipadAt && to !== 0);
      if (to === ipadAt) {
        // close the sketchbook, then set the iPad down on it
        if (cur === 0) return land(to, { focus });
        return go(0, { onTheWay: true, then: () => setTimeout(() => land(ipadAt, { focus }), reduceMotion.matches ? 0 : 420) });
      }
      if (cur === ipadAt) {
        // lift the iPad off, then open the sketchbook to the page
        land(0);
        if (to !== 0) setTimeout(() => { if (cur === 0) go(to, { focus }); }, reduceMotion.matches ? 0 : 650);
        return;
      }
    }
    begin(to);
    if (turn.hard) viewCover(to === 0 && !passing);
    const [W, H] = size(), lift = turn.hard ? 0 : H * 0.14;
    const after = () => { finish(true); if (focus) pages[cur].el.focus({ preventScroll: true }); if (then) then(); };
    if (turn.forward) animate(rest(), [-W, H], 950, lift, after);
    else animate([-W, H], rest(), 950, lift, after);
  }
  const step = (d) => go(Math.min(pages.length - 1, Math.max(0, cur + d)));

  // Arrive on a page: update state, then let the handwriting write itself.
  function land(i, { focus = false } = {}) {
    const p = pages[i], toIpad = deskMode && p.id === "ipad";
    pages.forEach((q) => q.el.classList.remove("is-current"));
    cur = i;
    // under the iPad the sketchbook lies closed
    (toIpad ? pages[0] : p).el.classList.add("is-current");
    if (deskMode) {
      document.querySelector(".desk").classList.toggle("ipad-mode", toIpad);
      [stage, corner, backBtn].forEach((el) => { el.inert = toIpad; });
      deskIpad.setAttribute("aria-hidden", String(!toIpad)); deskIpad.inert = !toIpad;
      if (focus && toIpad) setTimeout(() => device.el.querySelector(".tile").focus({ preventScroll: true }), 1200);
    }
    history.replaceState(null, "", p.id === "ipad" && device && device.isOpen() ? location.hash : `#/${p.id}`);
    tabs.forEach((t, k) => t.setAttribute("aria-current", String(sections[k][0] === p.section)));
    backBtn.hidden = i === 0;
    corner.hidden = i === pages.length - 1;
    setDog(hasDog(i) && !toIpad);
    corner.setAttribute("aria-label", i === 0 ? "Open the sketchbook" : "Next page");
    if (toIpad) passing = false;
    viewCover(i === 0 && !passing);
    book.classList.toggle("cover-current", i === 0 || toIpad);
    book.classList.toggle("is-open", i !== 0 && !toIpad);
    book.classList.toggle("has-turned", i > 1 && !toIpad);
    if (i > 1 && !toIpad && !$(".turned").childElementCount) layPile(i - 1);
    stage.querySelectorAll("video").forEach((v) => v.pause());
    // handwriting writes itself in on arrival; the name on the cover only does so if the site opens on the cover
    if (!(p.id === "cover" && coverWritten)) p.el.querySelectorAll(".write").forEach((w) => { w.classList.remove("writing"); void w.offsetWidth; w.classList.add("writing"); });
    coverWritten = true;
    // have the neighbouring drawings ready before their page is turned
    (async () => { for (const n of [i, i + 1, i - 1]) if (pages[n]) await sharpen(pages[n].el); })();
    sizeInk(p.el);
    updateErase();
  }

  /* ---------- grabbing the corner ---------- */
  let drag = null; // { x, y, moved }
  const local = (e) => { const r = stage.getBoundingClientRect(); const k = stage.clientWidth / r.width || 1; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };

  // In the closing-book iPad mode, the page after the last drawing is the iPad: the corner
  // then closes the book and sets the iPad down instead of curling a page.
  const nextIsIpad = () => deskMode && pages[cur + 1] && pages[cur + 1].id === "ipad";
  corner.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || turn || drag || cur >= pages.length - 1 || nextIsIpad()) return;
    begin(cur + 1); turn.peek = true;
    const [W, H] = size();
    animate(rest(), turn.hard ? [W - 60, H] : [W - 120, H - 80], 320, 0);
  });
  corner.addEventListener("pointerleave", () => {
    if (!turn || !turn.peek || drag) return;
    const [W, H] = size();
    animate(turn.P, rest(), 280, 0, () => finish(false));
  });
  corner.addEventListener("pointerdown", (e) => {
    if (nextIsIpad() && !turn) { e.preventDefault(); go(cur + 1); return; }
    if (turn && !turn.peek) finish(true); // let a turn in progress land first
    if (cur >= pages.length - 1) return;
    if (!turn) begin(cur + 1);
    stop();
    turn.peek = false;
    drag = { x: e.clientX, y: e.clientY, moved: false };
    corner.setPointerCapture(e.pointerId);
  });
  corner.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!turn || (e.pointerType === "mouse" && !e.buttons)) { drag = null; return; }
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    if (drag.moved) render(local(e));
  });
  const release = (e) => {
    if (!drag || !turn) { drag = null; return; }
    const [W, H] = size(), moved = drag.moved;
    drag = null;
    const P = turn.P || rest();
    if (!moved || P[0] < W * 0.8 || e.type === "keyup") { if (turn.hard) viewCover(false); animate(P, [-W, H], moved ? 600 : 900, moved ? H * 0.06 : H * 0.14, () => finish(true)); }
    else animate(P, rest(), 380, 0, () => finish(false));
  };
  corner.addEventListener("pointerup", release);
  corner.addEventListener("lostpointercapture", (e) => { if (drag) release(e); });
  corner.addEventListener("pointercancel", () => { if (turn) { const [W, H] = size(); drag = null; animate(turn.P, rest(), 300, 0, () => finish(false)); } });
  corner.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(1); } });

  backBtn.addEventListener("click", () => step(-1));
  $(".leaf-back").addEventListener("click", () => step(-1)); // the turned pages on the left
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest("video, input, textarea"))) return;
    const inDevice = device && device.isOpen() && pages[cur] && pages[cur].id === "ipad";
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); if (!(inDevice && device.stepArt(1))) step(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); if (!(inDevice && device.stepArt(-1))) step(-1); }
    if (inDevice && (e.key === "+" || e.key === "=")) device.zoomBy(1.5);
    if (inDevice && e.key === "-") device.zoomBy(1 / 1.5);
    if (inDevice && e.key === "0") device.resetZoom();
    if (e.key === "Escape") { if (inDevice) device.close(); else if (pencilOn) setPencil(false); }
  });

  // swipe on touch screens
  let sw = null;
  stage.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !e.target.closest(".ink, .screen")) sw = [e.clientX, e.clientY]; });
  stage.addEventListener("pointerup", (e) => {
    if (!sw) return;
    const dx = e.clientX - sw[0], dy = e.clientY - sw[1]; sw = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });

  /* ======================================================
     The pencil: pick it up to draw on any page.
     Each page keeps its own drawing, so it turns with the page.
     ====================================================== */
  const pencil = $(".pencil"), eraseBtn = $(".erase"), hint = $(".pencil-hint");
  let pencilOn = false;
  const marks = new Set();
  function setPencil(on) {
    pencilOn = on;
    document.body.classList.toggle("pencil-on", on);
    pencil.setAttribute("aria-pressed", String(on));
    hint.textContent = on ? "put it back" : "pick me up";
    if (!on) penShadow.classList.remove("is-shown", "is-pressed");
  }
  // the whole space where the pencil lies, down to its label, picks it up or puts it back;
  // the rub-out link and the smoothing slider below keep their own jobs
  $(".tools").addEventListener("click", (e) => {
    if (e.target.closest(".erase, .smooth")) return;
    setPencil(!pencilOn);
  });

  // The pencil in your hand casts a shadow on whatever is below it. Lifted, the shadow falls
  // a little down and to the right of the tip; pressed to the paper, it closes in under it.
  const penShadow = h("div", { class: "pen-shadow", "aria-hidden": "true" });
  // a whole pencil's length, tip at the origin, pointing the same way as the pencil cursor
  // two shapes, each with a properly tapered tip: a cursor-sized one for the sketchbook,
  // a whole pencil for the desk (squashing the long one flattened its point)
  penShadow.innerHTML = `<div class="pen-shadow__offset"><svg viewBox="0 0 170 12" width="170" height="12">
    <path class="pen-shadow__long" d="M0 6L14 1H166a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H14Z"/>
    <path class="pen-shadow__short" d="M0 6L11 1.6H33a2.2 2.2 0 0 1 2.2 2.2v4.4A2.2 2.2 0 0 1 33 10.4H11Z"/></svg></div>`;
  document.body.append(penShadow);
  let shadowRaf = 0, sxy = [0, 0];
  addEventListener("pointermove", (e) => {
    if (!pencilOn || e.pointerType === "touch") return;
    sxy = [e.clientX, e.clientY];
    penShadow.classList.add("is-shown");
    // over the sketchbook (or the iPad on it) the shadow is the size of the pencil cursor;
    // out on the desk it stretches to a whole pencil
    const over = e.target.closest && e.target.closest(".book, .desk-ipad");
    penShadow.classList.toggle("is-over-book", !!over);
    // on the smoothing slider you're using your hand, not the pencil: no pencil shadow there
    penShadow.classList.toggle("is-off", !!(e.target.closest && e.target.closest(".smooth")));
    if (!shadowRaf) shadowRaf = requestAnimationFrame(() => {
      shadowRaf = 0;
      penShadow.style.transform = `translate(${sxy[0]}px, ${sxy[1]}px)`;
    });
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => penShadow.classList.remove("is-shown"));
  addEventListener("pointerdown", () => { if (pencilOn) penShadow.classList.add("is-pressed"); });
  addEventListener("pointerup", () => penShadow.classList.remove("is-pressed"));
  addEventListener("pointercancel", () => penShadow.classList.remove("is-pressed"));

  function sizeInk(pageEl) {
    const c = pageEl.querySelector(".ink"), r = { width: pageEl.offsetWidth, height: pageEl.offsetHeight }; // its real size, however far back the view is
    if (!r.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), hh = Math.round(r.height * dpr);
    if (c.width === w && c.height === hh) return;
    let keep = null;
    if (marks.has(c)) { keep = document.createElement("canvas"); keep.width = c.width; keep.height = c.height; keep.getContext("2d").drawImage(c, 0, 0); }
    c.width = w; c.height = hh;
    const ctx = c.getContext("2d");
    if (keep) ctx.drawImage(keep, 0, 0, w, hh);
  }
  // One stroke on a canvas: pos turns an event into [x, y, pressure] in screen pixels, k is canvas pixels per screen pixel.
  function startStroke(c, e, { pos, k, colour }) {
    const ctx = c.getContext("2d"), fresh = !marks.has(c);
    let before = null;
    if (e.pointerType === "touch") { before = document.createElement("canvas"); before.width = c.width; before.height = c.height; before.getContext("2d").drawImage(c, 0, 0); }
    // Smoothing works like a stabiliser: the drawn point trails the pen by a set amount,
    // which irons out wobble, and the stroke is laid down as curves through midpoints.
    const lag = (smoothing / 100) * 0.9;
    let raw = pos(e), sm = raw.slice(), ctrl = raw.slice(), from = raw.slice();
    const curve = (a, cp, b, pressure) => {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = colour;
      ctx.globalAlpha = 0.45 + pressure * 0.45;
      ctx.lineWidth = 0.7 + pressure * 2.6;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(cp[0], cp[1], b[0], b[1]); ctx.stroke();
    };
    const advance = (p) => {
      sm = [sm[0] + (p[0] - sm[0]) * (1 - lag), sm[1] + (p[1] - sm[1]) * (1 - lag), sm[2] + (p[2] - sm[2]) * (1 - lag)];
      const mid = [(ctrl[0] + sm[0]) / 2, (ctrl[1] + sm[1]) / 2];
      curve(from, ctrl, mid, sm[2]);
      from = mid; ctrl = sm.slice();
    };
    return {
      move(ev) {
        const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
        for (const pe of list.length ? list : [ev]) { raw = pos(pe); advance(raw); }
        if (!marks.has(c)) { marks.add(c); updateErase(); }
      },
      end() { // let the trailing line catch up to where the pen lifted
        for (let i = 0; i < 12 && Math.hypot(raw[0] - sm[0], raw[1] - sm[1]) > 0.5; i++) advance(raw);
        curve(from, ctrl, raw, sm[2]);
        if (!marks.has(c)) { marks.add(c); updateErase(); }
      },
      cancel() {
        if (before) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, c.width, c.height); ctx.drawImage(before, 0, 0); }
        if (fresh) { marks.delete(c); updateErase(); }
      },
    };
  }
  stage.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".ink"); if (!c) return;
    e.preventDefault(); getSelection().removeAllRanges(); // drawing never starts or keeps a text selection
    const stroke = startStroke(c, e, { k: c.width / c.clientWidth, colour: c.closest(".page--cover") ? "#f4f3ee" : "#26282b",
      pos: (ev) => { const r = c.getBoundingClientRect(), f = c.clientWidth / r.width || 1; return [(ev.clientX - r.left) * f, (ev.clientY - r.top) * f, ev.pressure || 0.5]; } });
    c.setPointerCapture(e.pointerId);
    const move = (ev) => stroke.move(ev);
    const up = () => {
      stroke.end();
      c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up);
    };
    c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  });

  // the smoothing slider, remembered between visits
  const smoothInput = $(".smooth input");
  let smoothing = +(localStorage.getItem("pencil-smoothing") ?? smoothInput.value);
  smoothInput.value = smoothing;
  smoothInput.addEventListener("input", () => { smoothing = +smoothInput.value; localStorage.setItem("pencil-smoothing", smoothing); });
  // the page's drawing, or the open piece's when the iPad is out
  function inkNow() {
    if (!pages[cur]) return null;
    return device && pages[cur].id === "ipad" ? device.ink() : pages[cur].el.querySelector(".ink");
  }
  function updateErase() {
    const c = inkNow(), onIpad = !!device && !!pages[cur] && pages[cur].id === "ipad";
    eraseBtn.hidden = !(c && marks.has(c));
    eraseBtn.textContent = onIpad ? "wipe it clean" : "rub it out";
    pencil.setAttribute("aria-label", onIpad ? "Pick up the Apple Pencil to draw on an open piece" : "Pick up the pencil to draw on any page");
  }
  eraseBtn.addEventListener("click", () => {
    const c = inkNow(); if (!c) return;
    const ctx = c.getContext("2d"); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height); marks.delete(c); updateErase();
  });


  /* ======================================================
     Start
     ====================================================== */
  drawSpiral(); drawDog();
  addEventListener("resize", () => { drawSpiral(); drawDog(); if (cur > 1) layPile(pileTop); if (cur >= 0) sizeInk(pages[cur].el); });
  const route = () => {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    const m = device && id.match(/^ipad\/(\d+)$/);
    if (m) { const first = cur < 0; go("ipad"); device.open(Math.min(D.ipad.length, +m[1]) - 1, { instant: first }); return; }
    go(indexOf(id) >= 0 ? id : "cover");
  };
  route();
  addEventListener("hashchange", route);
})();
