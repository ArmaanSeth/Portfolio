(() => {
  const D = window.PORTFOLIO;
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
  const flap = $(".flap"), shade = $(".fold-shadow");
  document.title = `${D.name}'s sketchbook`;

  /* ======================================================
     Spiral binding: one wire coil per hole, sized to the book
     ====================================================== */
  const spiral = $(".spiral");
  function drawSpiral() {
    const H = book.clientHeight, gap = 26, n = Math.floor((H - 30) / gap), y0 = (H - (n - 1) * gap) / 2;
    let coils = "";
    for (let i = 0; i < n; i++) {
      const y = y0 + i * gap;
      const wire = `M47 ${y - 1.5} C41 ${y - 13} 17 ${y - 15} 9 ${y - 5} C5 ${y + 1} 13 ${y + 7} 33 ${y + 5.5}`;
      coils += `
        <ellipse cx="47" cy="${y + .6}" rx="3.6" ry="4" fill="#9ea3a1"/>
        <ellipse cx="47" cy="${y}" rx="3.4" ry="3.8" fill="#2a2d30"/>
        <path d="${wire}" transform="translate(3 4)" stroke="rgba(20,24,26,.28)" stroke-width="4.5" fill="none" stroke-linecap="round" filter="url(#sb)"/>
        <path d="${wire}" stroke="url(#wire)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M45 ${y - 4} C39 ${y - 12.5} 19 ${y - 14} 11.5 ${y - 6.5}" stroke="rgba(255,255,255,.5)" stroke-width="1" fill="none" stroke-linecap="round"/>`;
    }
    spiral.setAttribute("viewBox", `0 0 80 ${H}`);
    spiral.innerHTML = `<defs>
        <linearGradient id="wire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b7177"/><stop offset=".45" stop-color="#2b2e32"/><stop offset="1" stop-color="#111214"/></linearGradient>
        <filter id="sb" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="1.4"/></filter>
      </defs>${coils}`;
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
  const picture = (d, thumb) => d.src
    ? h("img", { src: (thumb && d.thumb) || d.src, alt: thumb ? "" : `${d.title}, ${d.note}`, loading: "lazy", decoding: "async", draggable: "false" })
    : sketch(d.ratio || 0.75);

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
    stage.insertBefore(el, shade);
  };
  const indexOf = (id) => pages.findIndex((p) => p.id === id);
  const write = (text, cls = "") => h("h2", { class: `hand write ${cls}`, text, style: `--d:${Math.min(1400, 300 + text.length * 55)}ms` });

  add("cover", "cover", "Cover", h("section", { class: "page--cover" },
    h("div", { class: "cover__label" },
      h("h1", { class: "hand write", text: D.name, style: "--d:1300ms" }),
      h("p", { text: D.tagline })),
    h("p", { class: "hand cover__quote", text: `“${D.quote}”` }),
    h("p", { class: "hand cover__hint", text: "doodle on the cover, then grab the corner to open" }),
    h("div", { class: "cover__inside", "aria-hidden": "true" }),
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
      const frame = h("div", { class: `frame frame--${kind}`, style: `--r:${d.ratio || 0.75}` },
        kind === "paper" && [h("span", { class: "tape" }), h("span", { class: "tape" })],
        picture(d));
      tilt(frame);
      let playing = false;
      const play = d.video && h("button", { type: "button", class: "btn", text: "Play timelapse", onclick: () => {
        playing = !playing;
        frame.querySelector("img, svg, video").replaceWith(playing
          ? h("video", { src: d.video, controls: true, playsinline: true, autoplay: true, muted: true, "aria-label": `Timelapse of ${d.title}` })
          : picture(d));
        play.textContent = playing ? "Show finished piece" : "Play timelapse";
      } });
      add(`${section}/${i + 1}`, section, d.title, h("section", { class: "page--art" },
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
  if (IPAD_VIEW === "pages") drawings("ipad", "iPad", "Painted in Procreate on the iPad.", D.ipad, "ipad");
  else if (deskMode) {
    // the iPad takes the sketchbook's place on the desk
    device = ipad(D.ipad);
    deskIpad.firstElementChild.append(device.el);
    $(".desk").append(deskIpad);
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
    const view = h("div", { class: "view", hidden: true },
      h("div", { class: "view__bar" },
        h("button", { type: "button", class: "view__btn", text: "‹ Gallery", onclick: () => close() }),
        title, count),
      artBox,
      h("button", { type: "button", class: "view__nav view__nav--prev", "aria-label": "Previous artwork", onclick: () => stepArt(-1) }, "‹"),
      h("button", { type: "button", class: "view__nav view__nav--next", "aria-label": "Next artwork", onclick: () => stepArt(1) }, "›"),
      h("div", { class: "view__foot" }, play));
    const screen = h("div", { class: "screen" },
      h("div", { class: "status" }, clock, h("span", { class: "status__right" }, "100%", h("span", { class: "battery" }, h("span")))),
      h("div", { class: "gallery" },
        h("div", { class: "gallery__bar" }, h("span", { class: "gallery__title", text: "Gallery" }), h("span", { class: "gallery__count", text: `${list.length} artworks` })),
        h("div", { class: "gallery__grid" }, tiles)),
      view);
    screen.append(h("span", { class: "glare", "aria-hidden": "true" }));
    const el = h("div", { class: "device" }, h("span", { class: "device__cam", "aria-hidden": "true" }), screen);
    // lean toward the cursor; the glare slides across the glass as it moves
    const lean = (x, y) => {
      el.style.setProperty("--tx", `${(0.5 - y) * 10}deg`);
      el.style.setProperty("--ty", `${(x - 0.5) * 12}deg`);
      el.style.setProperty("--gx", `${20 + x * 60}%`);
      el.style.setProperty("--gy", `${20 + y * 60}%`);
      // the aluminium edge shows on whichever side tips toward you
      el.style.setProperty("--ex", String(((x - 0.5) * -1.6).toFixed(3)));
      el.style.setProperty("--ey", String((1 + (y - 0.5) * -1.2).toFixed(3)));
    };
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || reduceMotion.matches) return;
      const r = el.getBoundingClientRect();
      el.classList.add("is-leaning");
      lean((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    });
    el.addEventListener("pointerleave", () => { el.classList.remove("is-leaning"); ["--tx", "--ty", "--gx", "--gy", "--ex", "--ey"].forEach((p) => el.style.removeProperty(p)); });

    let at = -1, playing = false;
    const motion = () => !reduceMotion.matches;
    const curve = "cubic-bezier(.2, .8, .2, 1)";
    function show(i, dir = 0) {
      at = i;
      const d = list[i];
      title.textContent = d.title;
      count.textContent = `${i + 1} / ${list.length}`;
      play.hidden = !d.video; playing = false; play.textContent = "Play timelapse";
      const art = picture(d);
      art.removeAttribute && art.removeAttribute("loading");
      [...artBox.children].slice(0, -1).forEach((n) => n.remove()); // anything left from a quick double tap
      const old = artBox.lastElementChild;
      artBox.append(art);
      if (old && dir && motion()) {
        // slide a whole screen-width so a narrower piece never reveals the one behind it
        old.animate([{ transform: "none" }, { transform: `translateX(${-dir * 100}%)` }], { duration: 420, easing: curve }).onfinish = () => old.remove();
        art.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: "none" }], { duration: 420, easing: curve });
      } else if (old) old.remove();
      history.replaceState(null, "", `#/ipad/${i + 1}`);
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
      if (!instant) zoom(i, false);
    }
    function close() {
      if (at < 0) return;
      const i = at;
      zoom(i, true, () => { view.hidden = true; artBox.replaceChildren(); });
      at = -1;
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
      playing = !playing;
      artBox.replaceChildren(playing
        ? h("video", { src: d.video, controls: true, playsinline: true, autoplay: true, muted: true, "aria-label": `Timelapse of ${d.title}` })
        : picture(d));
      play.textContent = playing ? "Show finished piece" : "Play timelapse";
    });
    // swipe between artworks on the screen
    let sx = null;
    artBox.addEventListener("pointerdown", (e) => { if (!pencilOn) { sx = e.clientX; artBox.setPointerCapture(e.pointerId); } });
    artBox.addEventListener("pointermove", (e) => {
      if (sx == null) return;
      const img = artBox.lastElementChild; if (img) img.style.transform = `translateX(${(e.clientX - sx) * 0.6}px)`;
    });
    artBox.addEventListener("pointerup", (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx; sx = null;
      const img = artBox.lastElementChild; if (img) img.style.transform = "";
      if (Math.abs(dx) > 50) stepArt(dx < 0 ? 1 : -1);
    });
    return { el, open, close, stepArt, isOpen: () => at >= 0 };
  }

  add("projects", "projects", "Projects", h("section", {},
    h("div", { class: "page__inner" },
      write("Things I've built"),
      h("p", { class: "lede", text: "When I'm not drawing, I build with machine learning and language models. A few things I've made." }),
      h("ul", { class: "plist" }, D.projects.map((p) => h("li", { class: "project" },
        h("span", { class: "project__year", text: p.year }),
        h("div", {},
          h("h3", { text: p.title }),
          h("p", { text: p.summary }),
          h("div", { class: "project__meta" },
            h("span", { class: "project__stack", text: p.stack.join(", ") }),
            h("span", { class: "project__links" }, p.links.map((l) => h("a", { href: l.href, text: l.label })))))))))));

  add("about", "about", "About", h("section", {},
    h("div", { class: "page__inner" },
      write("About me"),
      h("div", { class: "about" },
        h("div", { class: "about__text" },
          D.about.map((t) => h("p", { text: t })),
          h("a", { class: "about__mail", href: `mailto:${D.email}`, text: D.email })),
        h("dl", {},
          Object.entries(D.tools).map(([k, list]) => [h("dt", { text: k }), h("dd", {}, h("ul", {}, list.map((t) => h("li", { text: t }))))]),
          h("dt", { text: "Find me on" }),
          h("dd", {}, h("ul", { class: "about__links" }, D.links.map((l) => h("li", {}, h("a", { href: l.href, text: l.label }))))))))));

  pages.forEach((p, i) => { if (i) p.el.append(h("span", { class: "page__no", "aria-hidden": "true", text: i + 1 })); });

  const sections = [["cover", "Cover"], ["sketchbook", "Sketchbook"], ["ipad", "iPad"], ["projects", "Projects"], ["about", "About"]];
  const tabs = sections.map(([id, label]) => h("a", { href: `#/${id}`, text: label, onclick: (e) => { e.preventDefault(); go(id, { focus: true }); } }));
  tabsNav.append(...tabs);

  /* ======================================================
     Tilt: drawings lean toward the cursor and catch the light
     ====================================================== */
  function tilt(frame) {
    frame.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || reduceMotion.matches || document.body.classList.contains("pencil-on")) return;
      const r = frame.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      frame.classList.add("is-tilting");
      frame.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
      frame.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
      frame.style.setProperty("--mx", `${x * 100}%`);
      frame.style.setProperty("--my", `${y * 100}%`);
    });
    frame.addEventListener("pointerleave", () => {
      frame.classList.remove("is-tilting");
      frame.style.setProperty("--rx", "0deg"); frame.style.setProperty("--ry", "0deg");
    });
  }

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
  // in CSS (.corner::before, 34px), so the peel starts and ends exactly on it.
  const DOG = 34;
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
    el.querySelector(".cover__inside").style.filter = `brightness(${1 - dim})`;
    el.style.opacity = a < -155 ? String((180 + a) / 25) : "";
    el.classList.toggle("flipped", a < -90);
    setDog(a < -70 && hasDog(turn.underIdx)); // shows once the cover has swung clear of the corner
    shade.style.clipPath = "";
    shade.style.backgroundImage = `linear-gradient(90deg, rgba(20,24,26,${(0.5 * Math.min(1, t * 6) * (1 - t)).toFixed(3)}) 0%, rgba(20,24,26,0) ${Math.round(25 + 60 * (1 - t))}%)`;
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
    const dx = W - P[0], dy = H - P[1], len = Math.hypot(dx, dy);
    if (len < 0.5) { turn.top.style.clipPath = ""; flap.style.clipPath = shade.style.clipPath = polygon([]); return; }
    const n = [dx / len, dy / len], M = [(W + P[0]) / 2, (H + P[1]) / 2], k = M[0] * n[0] + M[1] * n[1];
    const rect = [[0, 0], [W, 0], [W, H], [0, H]];
    const cut = polygon(halfPlane(rect, M, n, 1));
    turn.top.style.clipPath = polygon(halfPlane(rect, M, n, -1));
    flap.style.clipPath = shade.style.clipPath = cut;
    flap.style.transform = `matrix(${1 - 2 * n[0] * n[0]},${-2 * n[0] * n[1]},${-2 * n[0] * n[1]},${1 - 2 * n[1] * n[1]},${2 * k * n[0]},${2 * k * n[1]})`;
    const ang = (Math.atan2(n[0], -n[1]) * 180) / Math.PI;
    const L = Math.abs(W * n[0]) + Math.abs(H * n[1]);
    const f = (((M[0] - W / 2) * n[0] + (M[1] - H / 2) * n[1]) / L + 0.5) * 100;
    const spread = Math.min(16, 3 + (len / W) * 14);
    flap.style.backgroundImage = `linear-gradient(${ang}deg, transparent ${f - 1}%, rgba(20,24,26,.2) ${f}%, rgba(255,255,255,.45) ${f + 1.2}%, rgba(255,255,255,0) ${f + spread}%, rgba(20,24,26,.1) 100%), var(--noise)`;
    shade.style.backgroundImage = `linear-gradient(${ang}deg, transparent ${f}%, rgba(20,24,26,.5) ${f + 0.2}%, rgba(20,24,26,0) ${f + spread}%)`;
  }

  // Prepare a turn from the current page to page `to`.
  function begin(to) {
    stop();
    const forward = to > cur;
    const top = pages[forward ? cur : to].el, under = pages[forward ? to : cur].el;
    pages.forEach((p) => p.el.classList.remove("is-current", "is-under", "is-top"));
    top.classList.add("is-top"); under.classList.add("is-under");
    if (forward) under.scrollTop = 0; // a page you turn to starts at its top
    flap.style.backgroundColor = top.classList.contains("page--cover") ? "#5a5f63" : "";
    book.classList.add("turning");
    const underIdx = pages.findIndex((p) => p.el === under);
    spiral.classList.remove("jiggle"); void spiral.offsetWidth; spiral.classList.add("jiggle");
    turn = { to, forward, top, under, underIdx, P: null, hard: top.classList.contains("page--cover") };
    book.classList.toggle("hard", turn.hard);
    const [W, H] = size();
    render(forward ? rest() : [-W, H]);
  }

  function finish(landed) {
    stop();
    drag = null;
    if (!turn) return;
    const { to, top, under } = turn;
    top.style.clipPath = top.style.transform = top.style.filter = top.style.opacity = "";
    const coverShade = top.querySelector(".cover__shade"); if (coverShade) coverShade.style.opacity = "0";
    top.classList.remove("flipped");
    book.classList.remove("hard");
    [top, under].forEach((el) => el.classList.remove("is-top", "is-under"));
    book.classList.remove("turning");
    turn = null;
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
  function go(target, { focus = false, then = null } = {}) {
    const to = typeof target === "number" ? target : Math.max(0, indexOf(target));
    if (to < 0 || to >= pages.length) return;
    if (turn) finish(true);
    if (to === cur) return;
    if (cur < 0) return land(to);
    if (deskMode) {
      const ipadAt = indexOf("ipad");
      if (to === ipadAt) {
        // close the sketchbook, then set the iPad down on it
        if (cur === 0) return land(to, { focus });
        return go(0, { then: () => setTimeout(() => land(ipadAt, { focus }), 120) });
      }
      if (cur === ipadAt) {
        // lift the iPad off, then open the sketchbook to the page
        land(0);
        if (to !== 0) setTimeout(() => { if (cur === 0) go(to, { focus }); }, reduceMotion.matches ? 0 : 650);
        return;
      }
    }
    begin(to);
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
      if (focus && toIpad) setTimeout(() => device.el.querySelector(".tile").focus({ preventScroll: true }), 700);
    }
    history.replaceState(null, "", p.id === "ipad" && device && device.isOpen() ? location.hash : `#/${p.id}`);
    tabs.forEach((t, k) => t.setAttribute("aria-current", String(sections[k][0] === p.section)));
    backBtn.hidden = i === 0;
    corner.hidden = i === pages.length - 1;
    setDog(hasDog(i) && !toIpad);
    corner.setAttribute("aria-label", i === 0 ? "Open the sketchbook" : "Next page");
    book.classList.toggle("cover-current", i === 0 || toIpad);
    stage.querySelectorAll("video").forEach((v) => v.pause());
    // handwriting writes itself in on arrival; the name on the cover only does so if the site opens on the cover
    if (!(p.id === "cover" && coverWritten)) p.el.querySelectorAll(".write").forEach((w) => { w.classList.remove("writing"); void w.offsetWidth; w.classList.add("writing"); });
    coverWritten = true;
    sizeInk(p.el);
    updateErase();
  }

  /* ---------- grabbing the corner ---------- */
  let drag = null; // { x, y, moved }
  const local = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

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
    if (!moved || P[0] < W * 0.8 || e.type === "keyup") animate(P, [-W, H], moved ? 600 : 900, moved ? H * 0.06 : H * 0.14, () => finish(true));
    else animate(P, rest(), 380, 0, () => finish(false));
  };
  corner.addEventListener("pointerup", release);
  corner.addEventListener("lostpointercapture", (e) => { if (drag) release(e); });
  corner.addEventListener("pointercancel", () => { if (turn) { const [W, H] = size(); drag = null; animate(turn.P, rest(), 300, 0, () => finish(false)); } });
  corner.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); step(1); } });

  backBtn.addEventListener("click", () => step(-1));
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.target.closest && e.target.closest("video, input, textarea"))) return;
    const inDevice = device && device.isOpen() && pages[cur] && pages[cur].id === "ipad";
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); if (!(inDevice && device.stepArt(1))) step(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); if (!(inDevice && device.stepArt(-1))) step(-1); }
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
    const c = pageEl.querySelector(".ink"), r = pageEl.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * dpr), hh = Math.round(r.height * dpr);
    if (c.width === w && c.height === hh) return;
    let keep = null;
    if (marks.has(c)) { keep = document.createElement("canvas"); keep.width = c.width; keep.height = c.height; keep.getContext("2d").drawImage(c, 0, 0); }
    c.width = w; c.height = hh;
    const ctx = c.getContext("2d");
    if (keep) ctx.drawImage(keep, 0, 0, w, hh);
  }
  stage.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".ink"); if (!c) return;
    e.preventDefault(); getSelection().removeAllRanges(); // drawing never starts or keeps a text selection
    const ctx = c.getContext("2d"), dpr = c.width / c.clientWidth;
    const dark = c.closest(".page--cover");
    const pos = (ev) => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top, ev.pressure || 0.5]; };
    // Smoothing works like a stabiliser: the drawn point trails the pen by a set amount,
    // which irons out wobble, and the stroke is laid down as curves through midpoints.
    const lag = (smoothing / 100) * 0.9;
    let raw = pos(e), sm = raw.slice(), ctrl = raw.slice(), from = raw.slice();
    const curve = (a, cp, b, pressure) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.strokeStyle = dark ? "#f4f3ee" : "#26282b";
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
    c.setPointerCapture(e.pointerId);
    const move = (ev) => {
      const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [];
      for (const pe of list.length ? list : [ev]) { raw = pos(pe); advance(raw); }
      if (!marks.has(c)) { marks.add(c); updateErase(); }
    };
    const up = () => {
      // let the trailing line catch up to where the pen lifted
      for (let i = 0; i < 12 && Math.hypot(raw[0] - sm[0], raw[1] - sm[1]) > 0.5; i++) advance(raw);
      curve(from, ctrl, raw, sm[2]);
      c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up);
    };
    c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  });

  // the smoothing slider, remembered between visits
  const smoothInput = $(".smooth input");
  let smoothing = +(localStorage.getItem("pencil-smoothing") ?? smoothInput.value);
  smoothInput.value = smoothing;
  smoothInput.addEventListener("input", () => { smoothing = +smoothInput.value; localStorage.setItem("pencil-smoothing", smoothing); });
  function updateErase() { const c = pages[cur] && pages[cur].el.querySelector(".ink"); eraseBtn.hidden = !(c && marks.has(c)); }
  eraseBtn.addEventListener("click", () => {
    const c = pages[cur].el.querySelector(".ink");
    c.getContext("2d").clearRect(0, 0, c.width, c.height); marks.delete(c); updateErase();
  });

  /* ======================================================
     Start
     ====================================================== */
  drawSpiral();
  addEventListener("resize", () => { drawSpiral(); if (cur >= 0) sizeInk(pages[cur].el); });
  const route = () => {
    const id = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    const m = device && id.match(/^ipad\/(\d+)$/);
    if (m) { const first = cur < 0; go("ipad"); device.open(Math.min(D.ipad.length, +m[1]) - 1, { instant: first }); return; }
    go(indexOf(id) >= 0 ? id : "cover");
  };
  route();
  addEventListener("hashchange", route);
})();
