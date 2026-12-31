// PC OYUN RAFI - Node 18 veya üstü. Çalıştırma: node server.js
const http = require("http");
const fs = require("fs"), crypto = require("crypto"), path = require("path");
const cache = new Map(), sessions = new Map(), tries = new Map();
const USERS = path.join(__dirname, "users.json"); // şifreler özetlenmiş olarak saklanır
const users = new Map(fs.existsSync(USERS) ? JSON.parse(fs.readFileSync(USERS, "utf8")) : []);
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64);
const token = req => req.headers.cookie?.match(/(?:^|; )s=([a-f0-9]+)/)?.[1];

async function get(url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.t < 600e3) return hit.d; // 10 dakika sakla
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("Steam " + res.status);
  const d = await res.json();
  if (cache.size > 2000) cache.clear();
  cache.set(url, { t: Date.now(), d });
  return d;
}

const esc = (s = "") => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Steam'den gelen HTML'i düz metne çevirir
const text = (s = "") => String(s).replace(/<br\s*\/?>|<\/(li|p|h\d)>/gi, "\n").replace(/<[^>]*>/g, "")
  .replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const STORE = "https://store.steampowered.com";
const TR = "l=turkish&cc=TR";

function page(title, desc, body, q = "") {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="google-site-verification" content="hEaT_6LQpSQE_vkFirSuRs9tEwPqZ0F7PzDy16Mh8tM" />
<title>${esc(title)}</title><link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2048%2048%22%20width%3D%2244%22%20height%3D%2244%22%20aria-hidden%3D%22true%22%3E%3Crect%20width%3D%2248%22%20height%3D%2248%22%20rx%3D%2211%22%20fill%3D%22%234b32d6%22/%3E%3Crect%20x%3D%229%22%20y%3D%2212%22%20width%3D%228%22%20height%3D%2224%22%20rx%3D%222%22%20fill%3D%22%23ffc83d%22/%3E%3Crect%20x%3D%2220%22%20y%3D%228%22%20width%3D%228%22%20height%3D%2228%22%20rx%3D%222%22%20fill%3D%22%23fff%22/%3E%3Cpath%20d%3D%22M31%2014l7-2%206%2022-7%202z%22%20fill%3D%22%23ff5d7a%22/%3E%3Crect%20x%3D%226%22%20y%3D%2237%22%20width%3D%2236%22%20height%3D%224%22%20rx%3D%222%22%20fill%3D%22%23fff%22/%3E%3C/svg%3E"><meta name="description" content="${esc(desc)}">
<style>
body{margin:0;background:#14122b;color:#eceaff;font:16px/1.6 system-ui,sans-serif}
main{max-width:80rem;margin:auto;padding:1rem}
a{color:#ffc83d}img{max-width:100%;border-radius:6px}
form{display:flex;gap:.5rem;margin:1rem 0}
input{flex:1;padding:.7rem;font:inherit}button{padding:.7rem 1.2rem;font:inherit}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:1rem}
.pre{white-space:pre-line}
.card{background:#201d40;border-radius:8px;overflow:hidden;text-decoration:none;color:#eceaff}
.card:hover,.card:focus-visible{outline:3px solid #ffc83d}
.card img{display:block;width:100%;aspect-ratio:460/215;object-fit:cover;border-radius:0}
.card span{display:block;padding:.6rem;font-weight:600}
nav{display:flex;justify-content:space-between;margin:2rem 0}
.box{background:#201d40;border:1px solid #3a3668;border-radius:16px;padding:1.2rem;margin:1.2rem 0;animation:up .5s both}
.hero{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));gap:1.5rem;align-items:center}
.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(20rem,1fr));gap:1.5rem}
.info{display:grid;grid-template-columns:1fr 1fr;gap:1rem}small{display:block;opacity:.65}
em{background:#3a3668;border-radius:99px;padding:.2rem .7rem;font-style:normal;display:inline-block}
.btn{display:inline-block;background:#ffc83d;color:#17153a;border-radius:99px;padding:.4rem 1rem;font-weight:700;text-decoration:none}
#big{width:100%;aspect-ratio:16/9;object-fit:contain;background:#000}
.thumbs{display:flex;gap:.5rem;overflow-x:auto}.thumbs button{padding:0;border:0;background:none;flex:0 0 7rem;cursor:pointer}
.card{animation:up .5s both;transition:translate .2s}.card:hover{translate:0 -6px}
.tabs{display:flex;flex-wrap:wrap;gap:.5rem}.tabs a{padding:.4rem 1rem;border-radius:99px;background:#201d40;color:#eceaff;text-decoration:none}
.tabs a.on,.tabs a:hover{background:#ffc83d;color:#17153a}
.banner{display:grid;grid-template-columns:repeat(auto-fit,minmax(18rem,1fr));margin:1.2rem 0;background:linear-gradient(120deg,#4b32d6,#201d40);border-radius:16px;overflow:hidden;color:#fff;text-decoration:none;animation:up .5s both}
.banner img{width:100%;height:100%;object-fit:cover;border-radius:0}.banner div{padding:1.5rem;align-self:center}
.price{color:#ffc83d}
header{display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between}
.logo{display:flex;align-items:center;gap:.7rem;font-size:1.6rem;font-weight:800;text-decoration:none;color:#fff}
header form{width:100%;max-width:20rem}header input{min-width:0;padding:.45rem 1rem;border-radius:99px;border:1px solid #3a3668;background:#201d40;color:#eceaff}
header button{padding:.45rem 1rem;border-radius:99px;border:0;background:#ffc83d;color:#17153a;font-weight:700;cursor:pointer}
.banner[hidden]{display:none}
.auth{max-width:22rem;margin:2rem auto}.auth form{flex-direction:column}
@keyframes up{from{opacity:0;transform:translateY(20px)}}
#load{position:fixed;inset:0;background:#14122b;display:grid;place-content:center;justify-items:center;gap:1rem;z-index:9;animation:bye .3s 1s forwards}
#load i{width:3rem;height:3rem;border:5px solid #3a3668;border-top-color:#ffc83d;border-radius:50%;animation:spin .8s linear infinite}
@keyframes spin{to{rotate:360deg}}@keyframes bye{to{opacity:0;visibility:hidden}}
@media(prefers-reduced-motion:reduce){.card,.box{animation:none;transition:none}}
</style></head><body><div id="load"><i></i><b>Yükleniyor...</b></div><main>
<header><a class="logo" href="/"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect width="48" height="48" rx="11" fill="#4b32d6"/><rect x="9" y="12" width="8" height="24" rx="2" fill="#ffc83d"/><rect x="20" y="8" width="8" height="28" rx="2" fill="#fff"/><path d="M31 14l7-2 6 22-7 2z" fill="#ff5d7a"/><rect x="6" y="37" width="36" height="4" rx="2" fill="#fff"/></svg>PC OYUN RAFI</a>
<form action="/"><input name="q" value="${esc(q)}" placeholder="Steam'de oyun ara" aria-label="Oyun ara" ><button>Ara</button></form><a id="me" class="btn" href="/hesap">Giriş yap</a></header>
${body}</main>
<script>for (const b of document.querySelectorAll(".thumbs button")) b.onclick = () => document.getElementById("big").src = b.dataset.f;
fetch("/ben").then(r => r.text()).then(n => { if (n) document.getElementById("me").textContent = decodeURIComponent(n); });
const slides = document.querySelectorAll(".slide"); let at = 0;
if (slides.length > 1) setInterval(() => { slides[at].hidden = true; at = (at + 1) % slides.length; slides[at].hidden = false; }, 4000);</script></body></html>`;
}

// Steam'den büyük (616x353) kapak adreslerini toplu alır
async function covers(items) {
  try {
    const input = { ids: items.map(g => ({ appid: Number(g.id) })), context: { language: "turkish", country_code: "TR" }, data_request: { include_assets: true } };
    const d = await get("https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=" + encodeURIComponent(JSON.stringify(input)));
    const found = new Map((d.response?.store_items || []).map(x => [String(x.appid), x.assets]));
    for (const g of items) {
      const x = (d.response?.store_items || []).find(v => String(v.appid) === g.id);
      g.price = x?.is_free ? "Ücretsiz" : x?.best_purchase_option?.formatted_final_price;
      g.off = x?.best_purchase_option?.discount_pct;
      const a = found.get(g.id), f = a?.main_capsule || a?.header;
      if (f) g.big = "https://shared.akamai.steamstatic.com/store_item_assets/" + a.asset_url_format.replace("${FILENAME}", f);
    }
  } catch (e) { console.error(e.message); }
}

const grid = items => `<div class="grid">${items.map((g, i) => `<a class="card" style="animation-delay:${Math.min(i, 20) * 40}ms" href="/oyun/${g.id}">
<img src="${esc(g.big || g.img.replace(/capsule_sm_120[^\/?]*/, "header.jpg"))}" data-k="${esc(g.img)}" onerror="this.onerror=null;this.src=this.dataset.k" alt="" loading="lazy"><span>${esc(g.name)}<br><b class="price">${esc(g.price || "")}</b>${g.off ? ` <em>-%${Number(g.off)}</em>` : ""}</span></a>`).join("")}</div>`;

// Tüm oyunlar, sayfa sayfa (category1=998: yalnızca oyunlar)
const TABS = { pop: ["Çok satanlar", "filter=topsellers"], yeni: ["Yeni ve popüler", "filter=popularnew"],
  indirim: ["İndirimdekiler", "specials=1"], aksiyon: ["Aksiyon", "tags=19"], ryo: ["RYO", "tags=122"],
  strateji: ["Strateji", "tags=9"], yaris: ["Yarış", "tags=699"] };

async function list(q, p, k) {
  const tab = TABS[k] ? k : "pop";
  const d = await get(`${STORE}/search/results/?json=1&category1=998&count=50&start=${(p - 1) * 50}&term=${encodeURIComponent(q)}${q ? "" : "&" + TABS[tab][1]}&${TR}`);
  const items = (d.items || []).map(g => ({ name: g.name, img: g.logo, id: g.logo?.match(/\/apps\/(\d+)\//)?.[1] })).filter(g => g.id);
  await covers(items);
  const link = (n, t) => `<a href="/?q=${encodeURIComponent(q)}&k=${tab}&p=${n}">${t}</a>`;
  return page(q ? q + " araması" : "PC OYUN RAFI - Steam oyun fiyatları ve incelemeleri", "Steam oyunları hakkında bilgiler.",
    `<div class="tabs">${Object.entries(TABS).map(([id, t]) => `<a href="/?k=${id}"${!q && id === tab ? ' class="on"' : ""}>${t[0]}</a>`).join("")}</div>
${!q && p === 1 ? items.slice(0, 6).map((g, i) => `<a class="banner slide" href="/oyun/${g.id}"${i ? " hidden" : ""}><img src="${esc(g.big || g.img)}" alt=""><div><small>Öne çıkan ${i + 1}</small><h1>${esc(g.name)}</h1><b class="price">${esc(g.price || "")}</b><p><span class="btn">İncele</span></p></div></a>`).join("") : ""}
<h2>${q ? "Arama sonuçları" : TABS[tab][0]}</h2>${items.length ? grid(items) : "<p>Oyun bulunamadı.</p>"}
<nav>${p > 1 ? link(p - 1, "Önceki sayfa") : "<span></span>"}<b>Sayfa ${p}</b>${items.length ? link(p + 1, "Sonraki sayfa") : ""}</nav>`, q);
}

async function game(id) {
  const [info, rev] = await Promise.all([
    get(`${STORE}/api/appdetails?appids=${id}&${TR}`),
    get(`${STORE}/appreviews/${id}?json=1&language=all&purchase_type=all&num_per_page=0`).catch(() => ({}))
  ]);
  const g = info[id]?.data;
  // Yetişkin içerikli oyunlar gösterilmez
  if (!g || g.content_descriptors?.ids?.some(i => i === 3 || i === 4)) return null;
  const s = rev.query_summary || {};
  const score = s.total_reviews ? `%${Math.round(100 * s.total_positive / s.total_reviews)} olumlu (${s.total_reviews} inceleme)` : "Henüz yok";
  const price = g.is_free ? "Ücretsiz" : g.price_overview?.final_formatted || "Belirtilmemiş";
  const row = (k, v) => v ? `<p><b>${k}:</b> ${esc(v)}</p>` : "";
  const shots = [{ path_full: g.header_image, path_thumbnail: g.header_image }, ...(g.screenshots || []).slice(0, 10)];
  const info2 = (k, v) => v ? `<div><small>${k}</small>${esc(v)}</div>` : "";
  return page(`${g.name} - fiyat, sistem gereksinimleri, inceleme`, text(g.short_description),
    `<p><a href="/">← Geri dön</a></p>
<section class="box hero"><img src="${esc(g.header_image)}" alt="${esc(g.name)} kapağı"><div><h1>${esc(g.name)}</h1>
<p>${g.genres?.map(x => `<em>${esc(x.description)}</em>`).join(" ") || ""}</p><p>Oyuncu puanı: <b>${score}</b></p>
<a class="btn" href="${STORE}/app/${id}">Steam'de gör</a></div></section>
<section class="box"><h2>Oyun detayları</h2><div class="two"><div>
<img id="big" src="${esc(g.header_image)}" alt="Seçili görsel">
<div class="thumbs">${shots.map(x => `<button type="button" data-f="${esc(x.path_full)}"><img src="${esc(x.path_thumbnail)}" alt="Görseli büyüt" loading="lazy"></button>`).join("")}</div></div>
<div><p>${esc(text(g.short_description))}</p><div class="info">
${info2("Geliştirici", g.developers?.join(", "))}${info2("Çıkış tarihi", g.release_date?.date)}
${info2("Özellikler", g.categories?.slice(0, 5).map(x => x.description).join(", "))}${info2("Diller", text(g.supported_languages))}
${info2("Metacritic", g.metacritic?.score)}</div><p>Fiyat: <span class="btn">${esc(price)}</span></p></div></div></section>
<section class="box"><h2>Oyun hakkında</h2>
<div class="pre">${esc(text(g.about_the_game || g.detailed_description).trim()) || "Bu oyun için açıklama bulunamadı."}</div></section>
<section class="box"><h2>Sistem gereksinimleri</h2><div class="two">
<div class="pre">${esc(text(g.pc_requirements?.minimum))}</div><div class="pre">${esc(text(g.pc_requirements?.recommended))}</div></div></section>`);
}

const account = (user, msg = "") => page("Hesap - PC OYUN RAFI", "", `<section class="box auth">${user
  ? `<h2>Hoş geldin, ${esc(user)}</h2><form method="post" action="/cikis"><button>Çıkış yap</button></form>`
  : `<h2>Giriş yap</h2><p>${esc(msg)}</p><form method="post" action="/giris">
<input name="u" placeholder="Kullanıcı adı" required minlength="3" maxlength="20" autocomplete="username">
<input name="p" type="password" placeholder="Şifre (en az 8 karakter)" required minlength="8" maxlength="100" autocomplete="current-password">
<button name="do" value="in">Giriş yap</button><button name="do" value="new">Kayıt ol</button></form>`}</section>`);

async function login(req, res) {
  let body = "";
  for await (const c of req) { body += c; if (body.length > 2000) return req.destroy(); }
  const f = new URLSearchParams(body), name = (f.get("u") || "").trim(), pw = f.get("p") || "";
  const key = name.toLocaleLowerCase("tr"), ip = req.socket.remoteAddress;
  const fail = msg => { res.writeHead(400, { "content-type": "text/html; charset=utf-8" }); res.end(account(null, msg)); };
  const t = tries.get(ip) || { n: 0, at: Date.now() };
  if (Date.now() - t.at > 600e3) { t.n = 0; t.at = Date.now(); }
  tries.set(ip, t);
  if (++t.n > 20) return fail("Çok fazla deneme. 10 dakika sonra tekrar dene.");
  if (!/^[\p{L}\p{N}_]{3,20}$/u.test(name) || pw.length < 8 || pw.length > 100) return fail("Kullanıcı adı 3-20 harf veya rakam, şifre en az 8 karakter olmalı.");
  let user = users.get(key);
  if (f.get("do") === "new") {
    if (user) return fail("Bu kullanıcı adı alınmış.");
    const salt = crypto.randomBytes(16).toString("hex");
    user = { name, salt, hash: hash(pw, salt).toString("hex") };
    users.set(key, user);
    fs.writeFileSync(USERS, JSON.stringify([...users]));
  } else if (!user || !crypto.timingSafeEqual(hash(pw, user.salt), Buffer.from(user.hash, "hex"))) return fail("Kullanıcı adı ya da şifre yanlış.");
  const id = crypto.randomBytes(32).toString("hex");
  sessions.set(id, user.name);
  res.writeHead(303, { location: "/", "set-cookie": `s=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800` });
  res.end();
}

http.createServer(async (req, res) => {
  const send = (code, html) => { res.writeHead(code, { "content-type": "text/html; charset=utf-8" }); res.end(html); };
  try {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/sitemap.xml") { res.writeHead(200, { "content-type": "application/xml" }); return res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://pc-oyun-rafi.onrender.com/</loc></url></urlset>'); }
    if (req.method === "POST" && url.pathname === "/giris") return await login(req, res);
    if (req.method === "POST" && url.pathname === "/cikis") {
      sessions.delete(token(req));
      res.writeHead(303, { location: "/", "set-cookie": "s=; Path=/; Max-Age=0" });
      return res.end();
    }
    if (url.pathname === "/hesap") return send(200, account(sessions.get(token(req))));
    if (url.pathname === "/ben") return res.end(encodeURIComponent(sessions.get(token(req)) || ""));
    const m = url.pathname.match(/^\/oyun\/(\d+)$/);
    let html = null;
    if (url.pathname === "/") html = await list(url.searchParams.get("q") || "", Math.max(1, parseInt(url.searchParams.get("p")) || 1), url.searchParams.get("k"));
    else if (m) html = await game(m[1]);
    html ? send(200, html) : send(404, page("Bulunamadı", "", "<p>Sayfa bulunamadı.</p>"));
  } catch (e) {
    console.error(e);
    send(502, page("Hata", "", `<p>Steam'den bilgi alınamadı. Biraz sonra tekrar dene.</p><p>Hata: ${esc(e.message)} ${esc(e.cause?.code || e.cause?.message || "")}</p>`));
  }
}).listen(process.env.PORT || 3000, () => console.log("Site hazır: http://localhost:3000"));
