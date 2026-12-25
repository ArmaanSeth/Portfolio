// Brings the site up to date from Pinterest and GitHub:  node tools/update/update.js
// - new pins on the boards in settings.json become drawings (the picture is copied into assets/art/)
// - a drawing takes the title its pin has on Pinterest; without one it keeps the title written here
// - new GitHub repositories become projects, if they have a description and a website, or the topic "portfolio"
// - every project's picture follows the first screenshot in its README
// - star counts are refreshed
// Everything it finds goes into auto.js. It never touches content.js, and never removes a drawing.
// GitHub runs it every day (.github/workflows/update.yml). Nothing to install; needs Node 20 or newer.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "../.."), at = (...p) => path.join(ROOT, ...p);
const S = JSON.parse(fs.readFileSync(path.join(__dirname, "settings.json"), "utf8"));
const SEEN = path.join(__dirname, "seen.json"), AUTO = at("auto.js"), PREFIX = "window.PORTFOLIO_AUTO = ";
const seen = new Set(JSON.parse(fs.readFileSync(SEEN, "utf8")));
const readAuto = () => { const t = fs.readFileSync(AUTO, "utf8"); return JSON.parse(t.slice(t.indexOf(PREFIX) + PREFIX.length).trim().replace(/;$/, "")); };
const auto = fs.existsSync(AUTO) ? readAuto() : { stars: {}, paper: [], ipad: [], projects: [] };
auto.images ||= {};
auto.titles ||= {};
const problems = [];

async function get(url, headers = {}) {
  for (let go = 1; ; go++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0", ...headers }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return r;
      if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`${r.status} ${url}`), { final: true });
      throw new Error(`${r.status} ${url}`);
    } catch (e) { if (e.final || go === 3) throw e; await new Promise((w) => setTimeout(w, 1500 * go)); }
  }
}
const unescape = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, "&");
const tag = (xml, t) => unescape((xml.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || ["", ""])[1]).trim();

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

async function drawings(board, { section, note }) {
  const xml = await (await get(`https://www.pinterest.com/${S.pinterest}/${board}.rss`)).text();
  const items = xml.match(/<item>[\s\S]*?<\/item>/g);
  if (!items) throw new Error(`the ${board} board came back empty`);
  for (const item of items) {
    const m = unescape(item).match(/https:\/\/i\.pinimg\.com\/[^/]+\/(\w\w\/\w\w\/\w\w\/(\w+)\.jpg)/), when = new Date(tag(item, "pubDate"));
    if (!m) continue;
    const [, file, id] = m;
    if (seen.has(id)) continue;
    try {
      const jpg = async (size) => Buffer.from(await (await get(`https://i.pinimg.com/${size}/${file}`)).arrayBuffer());
      const full = await jpg("originals").then((b) => (jpegSize(b), b.length < 1.5e6 ? b : jpg("736x"))).catch(() => jpg("736x"));
      const thumb = await jpg("474x"), [w, h] = jpegSize(full), name = `pin-${id.slice(0, 10)}.jpg`;
      fs.writeFileSync(at("assets/art", name), full); fs.writeFileSync(at("assets/art/thumbs", name), thumb);
      auto[section].push({ id, title: "Untitled", note, ratio: +(w / h).toFixed(3), added: (isNaN(when) ? new Date() : when).toISOString().slice(0, 10), src: `assets/art/${name}`, thumb: `assets/art/thumbs/${name}` });
      seen.add(id); console.log(`new drawing from ${board}: ${id}`);
    } catch (e) { problems.push(`${board} ${id}: ${e.message}`); }
  }
  auto[section].sort((a, b) => b.added.localeCompare(a.added));
}

// The titles typed on Pinterest. The feed leaves them out, so each pin's own page is read. (The page's <title>
// is no use: where there is no title, Pinterest makes up a headline there.) pins.json says which pin is which of
// the drawings in content.js.
async function titles() {
  const known = JSON.parse(fs.readFileSync(path.join(__dirname, "pins.json"), "utf8"));
  const file = Object.fromEntries(Object.entries(known).map(([id, name]) => [id, `assets/art/${name}.jpg`]));
  for (const d of [...auto.paper, ...auto.ipad]) file[d.id] = d.src;
  const todo = [];
  for (const board of Object.keys(S.boards)) {
    const list = (await (await get(`https://widgets.pinterest.com/v3/pidgets/boards/${S.pinterest}/${board}/pins/`)).json()).data.pins;
    for (const p of list) {
      const id = (Object.values(p.images || {})[0]?.url.match(/(\w+)\.jpg/) || [])[1];
      if (file[id]) todo.push([p.id, file[id]]);
    }
  }
  let missed = 0;
  const next = async () => {
    for (let one; (one = todo.shift());) {
      try {
        const page = await (await get(`https://www.pinterest.com/pin/${one[0]}/`)).text(), m = page.match(/"gridTitle":\s*("(?:[^"\\]|\\.)*")/);
        if (!m) { missed++; continue; } // the page looks different: keep what we had
        const title = JSON.parse(m[1]).trim();
        if (title && auto.titles[one[1]] !== title) console.log(`title: ${title}`);
        if (title) auto.titles[one[1]] = title; else delete auto.titles[one[1]];
      } catch { missed++; }
    }
  };
  await Promise.all([next(), next(), next()]);
  auto.titles = Object.fromEntries(Object.entries(auto.titles).sort(([a], [b]) => a.localeCompare(b)));
  if (missed) problems.push(`${missed} titles could not be read from Pinterest; they stay as they were`);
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
  for (const [board, how] of Object.entries(S.boards)) await drawings(board, how).catch((e) => problems.push(e.message));
  await titles().catch((e) => problems.push(e.message));
  await projects().catch((e) => problems.push(e.message));
  await pictures().catch((e) => problems.push(e.message));
  const text = `// Written by tools/update/update.js. A title typed on Pinterest wins over the one here.\n// You can edit notes and titles in the lists, or delete a drawing; it won't come back.\n${PREFIX}${JSON.stringify(auto, null, 2)};\n`;
  fs.writeFileSync(AUTO, text); fs.writeFileSync(SEEN, JSON.stringify([...seen], null, 1) + "\n");
  console.log(`${auto.paper.length + auto.ipad.length} drawings and ${auto.projects.length} projects added automatically so far`);
  problems.forEach((p) => console.log(`::warning::${p}`));
  process.exitCode = problems.length ? 1 : 0; // what worked is saved either way
})();
