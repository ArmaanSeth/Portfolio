// Brings the site up to date from Pinterest and GitHub:  node tools/update/update.js
// - new pins on the boards in settings.json become drawings (the picture is copied into assets/art/)
// - a pin whose picture changed gets the new picture, and keeps its place and title
// - a drawing whose pin was deleted, or moved to another board, leaves the site
// - a drawing takes the title its pin has on Pinterest; without one it keeps the title written here
// - new GitHub repositories become projects, if they have a description and a website, or the topic "portfolio"
// - every project's picture follows the first screenshot in its README
// - star counts are refreshed
// Everything it finds goes into auto.js. It never touches content.js: for drawings listed there,
// "gone" in auto.js hides them until they are pinned again, and "swaps" gives them a changed picture.
// GitHub runs it every day (.github/workflows/update.yml). Nothing to install; needs Node 20 or newer.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "../.."), at = (...p) => path.join(ROOT, ...p);
const S = JSON.parse(fs.readFileSync(path.join(__dirname, "settings.json"), "utf8"));
const SEEN = path.join(__dirname, "seen.json"), AUTO = at("auto.js"), PREFIX = "window.PORTFOLIO_AUTO = ";
const seen = JSON.parse(fs.readFileSync(SEEN, "utf8")); // every picture that was ever on the boards: its id, and its pin's number
const readAuto = () => { const t = fs.readFileSync(AUTO, "utf8"); return JSON.parse(t.slice(t.indexOf(PREFIX) + PREFIX.length).trim().replace(/;$/, "")); };
const auto = fs.existsSync(AUTO) ? readAuto() : { stars: {}, paper: [], ipad: [], projects: [] };
auto.images ||= {};
auto.titles ||= {};
auto.gone ||= [];
auto.swaps ||= {};
const problems = [], hiccups = []; // hiccups sort themselves out the next day

async function get(url, headers = {}) {
  for (let go = 1; ; go++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0", ...headers }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r;
      if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`${r.status} ${url}`), { final: true });
      throw new Error(`${r.status} ${url}`);
    } catch (e) { if (e.final || go === 3) throw e; await new Promise((w) => setTimeout(w, (/^429/.test(e.message) ? 8000 : 1500) * go)); }
  }
}

// width and height, straight from the JPEG
function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error("not a JPEG");
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    if (m === 0xff) { i++; continue; }
    i += m === 0x01 || (m >= 0xd0 && m <= 0xd9) ? 2 : 2 + b.readUInt16BE(i + 2);
  }
  throw new Error("no size in JPEG");
}

// pins.json says which pin is which of the drawings in content.js: picture id -> the picture's address there
const byHand = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname, "pins.json"), "utf8")))
  .map(([id, name]) => [id, `assets/art/${name}.jpg`]).map(([id, src]) => [auto.swaps[src]?.id || id, src]));
const widgets = "https://widgets.pinterest.com/v3/pidgets";
const pinPage = async (pin) => (await get(`https://www.pinterest.com/pin/${pin}/`)).text();

async function drawings() {
  // what is on the boards now: picture id -> its pin's number, its file and its section
  const now = {}, sections = Object.values(S.boards);
  let whole = true; // whether every pin is in these lists
  for (const [board, how] of Object.entries(S.boards)) {
    const { data } = await (await get(`${widgets}/boards/${S.pinterest}/${board}/pins/`)).json(); // the 50 newest
    if (!data || !Array.isArray(data.pins)) throw new Error(`the ${board} board could not be read`);
    if (!data.pins.length || data.pins.length !== data.board?.pin_count) whole = false;
    for (const p of data.pins) {
      const m = (Object.values(p.images || {})[0]?.url || "").match(/pinimg\.com\/[^/]+\/(\w\w\/\w\w\/\w\w\/(\w+)\.jpg)/);
      if (m && !now[m[2]]) now[m[2]] = { pin: p.id, file: m[1], ...how };
    }
  }

  // new ones, and pins whose picture changed
  const drop = (d) => { for (const f of [d.src, d.thumb]) if (/^assets\/art\/(thumbs\/)?pin-\w+\.jpg$/.test(f)) fs.rmSync(at(f), { force: true }); };
  async function copy(id, file) {
    const jpg = async (size) => Buffer.from(await (await get(`https://i.pinimg.com/${size}/${file}`)).arrayBuffer());
    const full = await jpg("originals").then((b) => (jpegSize(b), b.length < 1.5e6 ? b : jpg("736x"))).catch(() => jpg("736x"));
    const thumb = await jpg("474x"), [w, h] = jpegSize(full), name = `pin-${id.slice(0, 10)}.jpg`;
    fs.writeFileSync(at("assets/art", name), full); fs.writeFileSync(at("assets/art/thumbs", name), thumb);
    return { id, ratio: +(w / h).toFixed(3), src: `assets/art/${name}`, thumb: `assets/art/thumbs/${name}` };
  }
  for (const [id, { pin, file, section, note }] of Object.entries(now)) {
    if (id in seen || byHand[id]) { seen[id] = pin; continue; }
    const old = Object.keys(seen).find((k) => seen[k] === pin && !now[k]); // the same pin, with another picture
    try {
      const mine = old && [...auto.paper, ...auto.ipad].find((d) => d.id === old), hand = old && byHand[old];
      if (mine) {
        const was = { ...mine }; Object.assign(mine, await copy(id, file)); drop(was);
        if (auto.titles[was.src]) { auto.titles[mine.src] = auto.titles[was.src]; delete auto.titles[was.src]; }
      } else if (hand) {
        const was = auto.swaps[hand]; auto.swaps[hand] = await copy(id, file); if (was) drop(was);
        delete byHand[old]; byHand[id] = hand;
      } else if (!old) { // (else: one that was deleted from auto.js by hand, which stays away)
        const pic = await copy(id, file), when = new Date(((await pinPage(pin)).match(/"created_?[aA]t":\s*"([^"]+)"/) || [])[1]);
        auto[section].push({ id, title: "Untitled", note, ratio: pic.ratio, added: (isNaN(when) ? new Date() : when).toISOString().slice(0, 10), src: pic.src, thumb: pic.thumb });
      }
      seen[id] = pin; if (old) delete seen[old];
      console.log(old ? `changed picture: ${old} is now ${id}` : `new drawing: ${id}`);
    } catch (e) { hiccups.push(`${id}: ${e.message}`); }
  }

  // ones that left. Not being listed is not enough (a long board is cut off at 50): Pinterest has to say that the pin
  // is gone, or that it now lies on some other board. (Where the pin's number was never noted, complete lists must do.)
  const ours = Object.keys(S.boards).map((b) => `/${S.pinterest}/${b}/`.toLowerCase());
  const shown = [...Object.keys(byHand), ...auto.paper.map((d) => d.id), ...auto.ipad.map((d) => d.id)];
  const ask = shown.filter((id) => !now[id] && seen[id]), left = new Set(whole ? shown.filter((id) => !now[id] && !seen[id]) : []);
  for (let i = 0; i < ask.length; i += 20) {
    const some = ask.slice(i, i + 20), answer = [].concat((await (await get(`${widgets}/pins/info/?pin_ids=${some.map((id) => seen[id]).join()}`)).json()).data);
    for (const id of some) {
      const p = answer.find((x) => x && String(x.id) === seen[id]);
      if (p && (p.error === "Not found" || (p.board && p.board.url && !ours.includes(p.board.url.toLowerCase())))) left.add(id);
    }
  }
  for (const section of new Set(sections.map((s) => s.section))) {
    for (const d of auto[section].filter((d) => left.has(d.id))) {
      auto[section].splice(auto[section].indexOf(d), 1);
      drop(d); delete auto.titles[d.src]; delete seen[d.id]; // pinned again, it comes back
      console.log(`removed, its pin is gone: ${d.title}`);
    }
    auto[section].sort((a, b) => b.added.localeCompare(a.added));
  }
  const before = new Set(auto.gone);
  auto.gone = Object.keys(byHand).filter((id) => left.has(id) || (before.has(byHand[id]) && !now[id])).map((id) => byHand[id]).sort();
  for (const f of auto.gone) if (!before.has(f)) console.log(`hidden, its pin is gone: ${f}`);
  for (const f of before) if (!auto.gone.includes(f)) console.log(`back, it is pinned again: ${f}`);
  return now;
}

// The titles typed on Pinterest, from each pin's own page. (The page's <title> is no use: where there is no title,
// Pinterest makes up a headline there.)
async function titles(now) {
  const file = { ...byHand }, todo = [];
  for (const d of [...auto.paper, ...auto.ipad]) file[d.id] = d.src;
  for (const id in now) if (file[id]) todo.push([now[id].pin, file[id]]);
  let missed = 0;
  const next = async () => {
    for (let one; (one = todo.shift());) {
      try {
        const m = (await pinPage(one[0])).match(/"gridTitle":\s*("(?:[^"\\]|\\.)*")/);
        if (!m) { missed++; continue; } // the page looks different: keep what we had
        const title = JSON.parse(m[1]).trim();
        if (title && auto.titles[one[1]] !== title) console.log(`title: ${title}`);
        if (title) auto.titles[one[1]] = title; else delete auto.titles[one[1]];
      } catch { missed++; }
    }
  };
  await Promise.all([next(), next(), next()]);
  auto.titles = Object.fromEntries(Object.entries(auto.titles).sort(([a], [b]) => a.localeCompare(b)));
  if (missed) hiccups.push(`${missed} titles could not be read from Pinterest; they stay as they were`);
}

async function projects() {
  const api = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const repos = await (await get(`https://api.github.com/users/${S.github}/repos?per_page=100&sort=created`, api)).json();
  if (!Array.isArray(repos) || !repos.length) throw new Error("GitHub returned no repositories");
  auto.stars = Object.fromEntries(repos.filter((r) => !r.fork && r.stargazers_count >= 10).map((r) => [r.name, r.stargazers_count]));
  const written = fs.readFileSync(at("content.js"), "utf8").toLowerCase();
  const list = repos.filter((r) => !r.fork && !r.archived && r.description && !r.topics.includes(S.hideTopic)
    && !new RegExp(`github\\.com/${S.github}/${r.name.replace(/\./g, "\\.")}"`, "i").test(written) // already written up by hand
    && (r.topics.includes(S.topic) || (r.homepage && r.created_at >= S.newProjectsSince)));
  const next = [];
  for (const r of list) {
    const old = auto.projects.find((p) => p.repo === r.name);
    const langs = Object.keys(await (await get(r.languages_url, api)).json()).filter((l) => !["HTML", "CSS", "Shell", "Dockerfile", "Makefile"].includes(l)).slice(0, 4);
    if (!old) console.log(`new project: ${r.name}`);
    next.push({ repo: r.name, title: r.name.replace(/[-_]+/g, " ").replace(/^./, (c) => c.toUpperCase()), year: +r.created_at.slice(0, 4), created: r.created_at.slice(0, 10), summary: r.description, stack: langs,
      links: [{ label: "Code", href: r.html_url }, ...(/^https:\/\//.test(r.homepage || "") ? [{ label: "Live site", href: r.homepage }] : [])] });
  }
  auto.projects = next.sort((a, b) => b.created.localeCompare(a.created));
}

// Every project's picture follows its README: the first screenshot there, copied again whenever it changes.
// With none in the README, a project keeps the picture it has.
async function pictures() {
  const api = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const written = [...fs.readFileSync(at("content.js"), "utf8").matchAll(/label: "Code", href: "https:\/\/github\.com\/([\w.-]+\/[\w.-]+)"/g)].map((m) => m[1]);
  for (const repo of new Set([...auto.projects.map((p) => p.links[0].href.split("/").slice(-2).join("/")), ...written])) {
    try {
      const found = await firstPicture(repo, api);
      if (!found) continue;
      const file = `assets/projects/${repo.split("/")[1].toLowerCase()}-${crypto.createHash("sha256").update(found.bytes).digest("hex").slice(0, 8)}.${found.ext}`;
      const old = auto.images[repo];
      if (old === file && fs.existsSync(at(file))) continue;
      fs.writeFileSync(at(file), found.bytes); auto.images[repo] = file;
      if (old && old !== file) fs.rmSync(at("assets/projects", path.basename(old)), { force: true }); // the copy it replaces
      console.log(`new picture for ${repo}`);
    } catch (e) { problems.push(`picture for ${repo}: ${e.message}`); }
  }
}
async function firstPicture(repo, api) {
  let md;
  try { md = await (await get(`https://api.github.com/repos/${repo}/readme`, { ...api, accept: "application/vnd.github.raw" })).text(); }
  catch (e) { if (e.message.startsWith("404")) return; throw e; } // no README
  for (const [, a, b] of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+?src=["']([^"']+)/g)) {
    let u;
    try { u = new URL((a || b).replace(/github\.com\/([^/]+\/[^/]+)\/blob\//, "raw.githubusercontent.com/$1/"), `https://raw.githubusercontent.com/${repo}/HEAD/`); } catch { continue; }
    if (u.protocol !== "https:" || !/(^|\.)(githubusercontent\.com|github\.com)$/.test(u.hostname) || /badge|shields/.test(u.href)) continue;
    let res;
    try { res = await get(u.href); } catch (e) { if (e.final) continue; throw e; } // a dead link: try the next one
    const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[(res.headers.get("content-type") || "").split(";")[0]];
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!ext || bytes.length < 5000) continue; // not a picture, or only an icon
    if (bytes.length > 3e6) { console.log(`skipped a picture over 3 MB in ${repo}`); continue; }
    return { bytes, ext };
  }
}

(async () => {
  await drawings().then(titles).catch((e) => problems.push(e.message));
  await projects().catch((e) => problems.push(e.message));
  await pictures().catch((e) => problems.push(e.message));
  const text = `// Written by tools/update/update.js. A title typed on Pinterest wins over the one here.\n// You can edit notes and titles in the lists, or delete a drawing; it won't come back.\n// A drawing whose pin is deleted leaves by itself (\"gone\" hides the ones listed in content.js).\n${PREFIX}${JSON.stringify(auto, null, 2)};\n`;
  fs.writeFileSync(AUTO, text); fs.writeFileSync(SEEN, JSON.stringify(seen, null, 1) + "\n");
  console.log(`${auto.paper.length + auto.ipad.length} drawings and ${auto.projects.length} projects added automatically so far`);
  [...problems, ...hiccups].forEach((p) => console.log(`::warning::${p}`));
  process.exitCode = problems.length ? 1 : 0; // what worked is saved either way
})();
