/* Kolayı Var — yönetim paneli ve çerezsiz ziyaretçi sayacı (Cloudflare Worker).
 *
 * Güvenlik özeti
 *  - /admin ve /admin/api/*: Cloudflare Access arkasında. Worker ayrıca her istekte Access'in imzalı
 *    JWT'sini (Cf-Access-Jwt-Assertion) Access genel anahtarlarıyla doğrular, süresini, hedef kitlesini (AUD)
 *    ve e-postanın ADMIN_EMAILS içinde olduğunu kontrol eder. Parola yok, gizli anahtar yok.
 *  - Durum değiştiren yönetim istekleri aynı kökenden ve özel başlıkla gelmek zorunda (CSRF koruması);
 *    yönetim API'si için CORS izni verilmez.
 *  - Sayaç (/c): yalnızca site kökeninden, yalnızca analitik izni verilmiş ziyaretçiler için çağrılır.
 *    IP saklanmaz, çerez yok, kalıcı kimlik yok. Canlı sayım için sekmeye özgü, 2 dakika sonra silinen
 *    rastgele bir kimlik kullanılır. Ülke ve şehir Cloudflare'in yaklaşık konum bilgisinden alınır.
 *  - Hız sınırı, girdi doğrulama, boyut sınırları, görsel türü ve imza (magic bytes) kontrolü, işlem geçmişi.
 */
const JSONH = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const SEC = { "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "permissions-policy": "camera=(), microphone=(), geolocation=()" };
const PANEL_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const j = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...JSONH, ...SEC, ...h } });
const IMG_TYPES = { "image/png": [0x89, 0x50, 0x4e, 0x47], "image/jpeg": [0xff, 0xd8, 0xff], "image/webp": [0x52, 0x49, 0x46, 0x46], "image/avif": null };
const MAX_IMG = 2 * 1024 * 1024;
const SLOTS = ["home-hero", "home-banner", "cat-fin", "cat-calc", "cat-edu", "cat-pdf", "cat-life", "cat-tech", "cat-game", "cat-news", "cat-space", "announce"];

/* ---------------- yardımcılar ---------------- */
const now = () => Date.now();
const dayOf = (ts) => new Date(ts + 3 * 3600e3).toISOString().slice(0, 10);        // Türkiye günü (UTC+3)
const hourOf = (ts) => new Date(ts + 3 * 3600e3).getUTCHours();
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
function cors(env, req) {
  const o = req.headers.get("origin");
  return o === env.SITE_ORIGIN ? { "access-control-allow-origin": o, "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" } : {};
}
function device(ua) { ua = ua || ""; if (/iPad|Tablet|Nexus 7|Nexus 10|SM-T|Kindle/i.test(ua)) return "Tablet"; if (/Mobi|Android|iPhone|iPod/i.test(ua)) return "Mobil"; return "Masaüstü"; }
function browser(ua) { ua = ua || ""; if (/Edg\//.test(ua)) return "Edge"; if (/OPR\/|Opera/.test(ua)) return "Opera"; if (/SamsungBrowser/.test(ua)) return "Samsung Internet"; if (/YaBrowser/.test(ua)) return "Yandex"; if (/Firefox\//.test(ua)) return "Firefox"; if (/Chrome\//.test(ua)) return "Chrome"; if (/Safari\//.test(ua)) return "Safari"; return "Diğer"; }
function source(ref, site) {
  if (!ref) return "Doğrudan";
  let h; try { h = new URL(ref).hostname.replace(/^www\./, ""); } catch { return "Doğrudan"; }
  if (h === new URL(site).hostname) return "Site içi";
  if (/(^|\.)google\./.test(h)) return "Google (organik)"; if (/bing\.com$/.test(h)) return "Bing"; if (/yandex\./.test(h)) return "Yandex"; if (/duckduckgo\.com$/.test(h)) return "DuckDuckGo";
  if (/chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google/.test(h)) return "Yapay zekâ asistanları";
  if (/facebook\.|instagram\.|t\.co$|twitter\.|x\.com$|whatsapp\.|tiktok\.|linkedin\.|reddit\./.test(h)) return "Sosyal medya";
  return h;
}
const CATS = [["Finans", /kdv|kredi|faiz|maas|maaş|doviz|altin|zam|tazminat|butce|odeme|abonelik|fiyat|akaryakit|market|teklif|kar-maliyet|finance|vat|loan|salary|budget|payment|subscription|price|exchange|gold/],
  ["Eğitim", /net-hes|puan|yks|kpss|lgs|ales|obp|ortalama|ders|sinav|soru|deneme|kelime-kart|burs|tatil|education|gpa|grade|study|flashcard|exam/],
  ["Dosya ve PDF", /pdf|jpg|word|gorsel|fotograf|ocr|tarayici|arka-plan|ses-kesme|image|photo|scanner|audio/],
  ["Canlı veriler", /deprem|hava|gundem|uzay|namaz|toplu-tasima|trafik|earthquake|weather|news|space/],
  ["Günlük yaşam", /gunluk|benim|aile|stok|ilac|sayac|arac|kargo|ev-isleri|giysem|yemek|tarif|kolay|e-devlet|kesinti|is-ilan|kariyer|mesai|daily|family|pantry|medication|meter|car|chore|wear|career|shift|my-day/]];
const catOf = (p) => (CATS.find((c) => c[1].test(p)) || ["Diğer"])[0];

/* Basit hız sınırı: isolate içi bellek + D1 (yalnızca kova anahtarı ve sayaç; IP saklanmaz, anahtar karma) */
const RL = new Map();
async function hashKey(s) { const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function limited(env, key, max, winSec) {
  const k = await hashKey(key + ":" + Math.floor(now() / (winSec * 1000)));
  const n = (RL.get(k) || 0) + 1; RL.set(k, n); if (RL.size > 5000) RL.clear();
  return n > max;
}

/* ---------------- Cloudflare Access JWT doğrulama ---------------- */
let JWKS = null, JWKS_AT = 0;
const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function verifyAccess(req, env) {
  if (!env.ACCESS_TEAM || !env.ACCESS_AUD || !env.ADMIN_EMAILS) return { ok: false, why: "Yönetim paneli henüz yapılandırılmadı (ACCESS_TEAM, ACCESS_AUD, ADMIN_EMAILS)." };
  const tok = req.headers.get("cf-access-jwt-assertion"); if (!tok) return { ok: false, why: "Cloudflare Access kimliği yok." };
  const [h, p, s] = tok.split("."); if (!s) return { ok: false, why: "Geçersiz kimlik." };
  const head = JSON.parse(new TextDecoder().decode(b64u(h))), body = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (!JWKS || now() - JWKS_AT > 3600e3) { const r = await fetch(`https://${env.ACCESS_TEAM}.cloudflareaccess.com/cdn-cgi/access/certs`); JWKS = (await r.json()).keys; JWKS_AT = now(); }
  const jwk = JWKS.find((k) => k.kid === head.kid); if (!jwk || head.alg !== "RS256") return { ok: false, why: "Bilinmeyen imza anahtarı." };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const good = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(s), new TextEncoder().encode(h + "." + p));
  if (!good) return { ok: false, why: "İmza doğrulanamadı." };
  const aud = Array.isArray(body.aud) ? body.aud : [body.aud];
  if (!aud.includes(env.ACCESS_AUD)) return { ok: false, why: "Hedef kitle uyuşmuyor." };
  if (body.exp * 1000 < now()) return { ok: false, why: "Oturum süresi doldu." };
  if (body.iss !== `https://${env.ACCESS_TEAM}.cloudflareaccess.com`) return { ok: false, why: "Yayımlayıcı uyuşmuyor." };
  const email = String(body.email || "").toLowerCase(), allowed = env.ADMIN_EMAILS.toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  if (!allowed.includes(email)) return { ok: false, why: "Bu hesap yönetici değil." };
  return { ok: true, email };
}
const audit = (env, who, action, detail) => env.DB.prepare("INSERT INTO audit (ts, who, action, detail) VALUES (?,?,?,?)").bind(now(), who, action, clip(detail, 500)).run();

/* ---------------- ayarlar ---------------- */
async function getConfig(env) {
  const rows = (await env.DB.prepare("SELECT k, v FROM settings").all()).results || [];
  const c = { announce: { text: "", link: "", tone: "info", on: false }, featured: [], hidden: [], images: {} };
  for (const r of rows) try { c[r.k] = JSON.parse(r.v); } catch {}
  return c;
}
function cleanPath(p) { p = clip(p, 200); return /^\/[a-z0-9\-\/]*$/i.test(p) ? p : null; }
function validConfig(body) {
  const out = {};
  if (body.announce) { const a = body.announce; out.announce = { on: !!a.on, text: clip(a.text, 220), link: /^(\/[a-z0-9\-\/]*|https:\/\/[^\s"<>]{1,300})$/i.test(a.link || "") ? a.link : "", tone: ["info", "warn", "ok"].includes(a.tone) ? a.tone : "info" }; }
  if (Array.isArray(body.featured)) out.featured = body.featured.map(cleanPath).filter(Boolean).slice(0, 12);
  if (Array.isArray(body.hidden)) out.hidden = body.hidden.map(cleanPath).filter(Boolean).slice(0, 100);
  return out;
}

/* ---------------- istatistik ---------------- */
async function stats(env, from, to) {
  const q = (sql, ...a) => env.DB.prepare(sql).bind(...a).all().then((r) => r.results || []);
  const [tot] = await q("SELECT COUNT(*) pv, SUM(sess) sessions, SUM(is_new) newv FROM hits WHERE day BETWEEN ? AND ?", from, to);
  const days = await q("SELECT day, COUNT(*) pv, SUM(sess) s FROM hits WHERE day BETWEEN ? AND ? GROUP BY day ORDER BY day", from, to);
  const top = (col, lim = 12) => q(`SELECT ${col} k, COUNT(*) n FROM hits WHERE day BETWEEN ? AND ? GROUP BY ${col} ORDER BY n DESC LIMIT ${lim}`, from, to);
  const [paths, sources, countries, cities, devices, browsers, hours] = await Promise.all([top("path", 25), top("src"), top("country"), top("city"), top("device"), top("browser"),
    q("SELECT hour k, COUNT(*) n FROM hits WHERE day = ? GROUP BY hour ORDER BY hour", to)]);
  const catMap = {}; paths.forEach((r) => { const c = catOf(r.k); catMap[c] = (catMap[c] || 0) + r.n; });
  return { from, to, pv: tot.pv || 0, sessions: tot.sessions || 0, newVisitors: tot.newv || 0, returning: Math.max(0, (tot.sessions || 0) - (tot.newv || 0)), days, paths, sources, countries, cities, devices, browsers, hours,
    categories: Object.entries(catMap).map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n) };
}

/* ---------------- yönlendirici ---------------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname, method = req.method;
    try {
      if (method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env, req) });

      /* 1) Sayaç */
      if (path === "/c" && method === "POST") {
        const h = cors(env, req);
        if (req.headers.get("origin") !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
        if (await limited(env, "c:" + (req.headers.get("cf-connecting-ip") || ""), 120, 60)) return new Response(null, { status: 429, headers: h });
        const len = +(req.headers.get("content-length") || 0); if (len > 2000) return new Response(null, { status: 413, headers: h });
        let b; try { b = JSON.parse(await req.text()); } catch { return new Response(null, { status: 400, headers: h }); }
        const p = cleanPath(b.p), sid = /^[a-z0-9]{8,24}$/.test(b.sid || "") ? b.sid : null; if (!p || !sid) return new Response(null, { status: 400, headers: h });
        const t = now();
        if (b.t === "hit") {
          const ua = req.headers.get("user-agent") || "", cf = req.cf || {};
          if (/bot|crawl|spider|slurp|preview|headless/i.test(ua)) return new Response(null, { status: 204, headers: h });
          await env.DB.prepare("INSERT INTO hits (ts, day, hour, path, ref, src, country, city, device, browser, lang, is_new, sess) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
            .bind(t, dayOf(t), hourOf(t), p, clip(b.r ? (() => { try { return new URL(b.r).hostname; } catch { return ""; } })() : "", 80), source(b.r, env.SITE_ORIGIN), clip(cf.country, 2), clip(cf.city, 60), device(ua), browser(ua), clip(b.l, 5), b.n ? 1 : 0, b.s ? 1 : 0).run();
        }
        await env.DB.prepare("INSERT INTO live (sid, path, ts) VALUES (?,?,?) ON CONFLICT(sid) DO UPDATE SET path=excluded.path, ts=excluded.ts").bind(sid, p, t).run();
        return new Response(null, { status: 204, headers: h });
      }

      /* 2) Herkese açık ayarlar (duyuru, öne çıkanlar, gizlenen araçlar, görseller) */
      if (path === "/api/public/config" && method === "GET") {
        const c = await getConfig(env);
        return j({ announce: c.announce.on ? c.announce : null, featured: c.featured, hidden: c.hidden, images: c.images }, 200, { ...cors(env, req), "cache-control": "public, max-age=300" });
      }
      if (path.startsWith("/img/") && method === "GET") {
        const key = path.slice(5); if (!/^[a-z0-9\-]+\.(png|jpg|webp|avif)$/.test(key)) return new Response("Bulunamadı", { status: 404 });
        const o = await env.IMAGES.get(key); if (!o) return new Response("Bulunamadı", { status: 404 });
        return new Response(o.body, { headers: { "content-type": o.httpMetadata?.contentType || "application/octet-stream", "cache-control": "public, max-age=86400", ...SEC } });
      }

      /* 3) Yönetim paneli */
      if (path === "/admin" || path === "/admin/" || path.startsWith("/admin/")) {
        const auth = await verifyAccess(req, env);
        if (!auth.ok) return new Response(`<!doctype html><meta charset="utf-8"><title>Yetkisiz</title><p style="font:16px system-ui;padding:40px">Erişim reddedildi: ${auth.why.replace(/[<>&]/g, "")}</p>`, { status: 403, headers: { "content-type": "text/html; charset=utf-8", ...SEC } });
        if (path === "/admin" || path === "/admin/") return new Response(PANEL_HTML, { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": PANEL_CSP, "cache-control": "no-store", ...SEC } });
        if (path === "/admin/panel.js") return new Response(PANEL_JS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store", ...SEC } });
        if (path === "/admin/panel.css") return new Response(PANEL_CSS, { headers: { "content-type": "text/css; charset=utf-8", "cache-control": "no-store", ...SEC } });
        /* durum değiştiren isteklerde CSRF koruması */
        if (method !== "GET") {
          if (req.headers.get("origin") !== url.origin || req.headers.get("x-kv-admin") !== "1") return j({ error: "İstek reddedildi (köken)." }, 403);
          if (await limited(env, "a:" + auth.email, 60, 60)) return j({ error: "Çok fazla istek, biraz bekleyin." }, 429);
        }
        if (path === "/admin/api/me") return j({ email: auth.email });
        if (path === "/admin/api/stats") {
          const to = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("to") || "") ? url.searchParams.get("to") : dayOf(now());
          const from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("from") || "") ? url.searchParams.get("from") : dayOf(now() - 27 * 864e5);
          return j(await stats(env, from, to));
        }
        if (path === "/admin/api/live") {
          const since = now() - 120e3;
          const byPath = (await env.DB.prepare("SELECT path k, COUNT(*) n FROM live WHERE ts > ? GROUP BY path ORDER BY n DESC").bind(since).all()).results || [];
          const recent = (await env.DB.prepare("SELECT ts, path, src, country, city, device FROM hits ORDER BY ts DESC LIMIT 40").all()).results || [];
          return j({ active: byPath.reduce((a, r) => a + r.n, 0), byPath, recent, at: now() });
        }
        if (path === "/admin/api/config" && method === "GET") return j(await getConfig(env));
        if (path === "/admin/api/config" && method === "PUT") {
          let body; try { body = await req.json(); } catch { return j({ error: "Geçersiz JSON." }, 400); }
          const v = validConfig(body), t = now();
          for (const [k, val] of Object.entries(v)) await env.DB.prepare("INSERT INTO settings (k, v, updated) VALUES (?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated").bind(k, JSON.stringify(val), t).run();
          await audit(env, auth.email, "ayar güncelleme", Object.keys(v).join(", "));
          return j({ ok: true, config: await getConfig(env) });
        }
        if (path === "/admin/api/images" && method === "GET") return j((await env.DB.prepare("SELECT * FROM images ORDER BY created DESC").all()).results || []);
        if (path === "/admin/api/images" && method === "POST") {
          const form = await req.formData(), f = form.get("file"), slot = String(form.get("slot") || "");
          if (!SLOTS.includes(slot)) return j({ error: "Geçersiz görsel alanı." }, 400);
          if (!f || typeof f === "string") return j({ error: "Dosya yok." }, 400);
          if (!(f.type in IMG_TYPES)) return j({ error: "Yalnızca PNG, JPEG, WebP veya AVIF yüklenebilir." }, 415);
          if (f.size > MAX_IMG) return j({ error: "Dosya en fazla 2 MB olabilir." }, 413);
          const buf = new Uint8Array(await f.arrayBuffer()), sig = IMG_TYPES[f.type];
          if (sig && !sig.every((b, i) => buf[i] === b)) return j({ error: "Dosya içeriği bildirilen türle uyuşmuyor." }, 415);
          if (f.type === "image/webp" && String.fromCharCode(...buf.slice(8, 12)) !== "WEBP") return j({ error: "Geçersiz WebP dosyası." }, 415);
          if (f.type === "image/avif" && String.fromCharCode(...buf.slice(4, 12)) !== "ftypavif") return j({ error: "Geçersiz AVIF dosyası." }, 415);
          const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/avif": "avif" }[f.type];
          const key = slot + "-" + now().toString(36) + "." + ext;
          await env.IMAGES.put(key, buf, { httpMetadata: { contentType: f.type } });
          await env.DB.prepare("INSERT INTO images (key, name, type, size, slot, created) VALUES (?,?,?,?,?,?)").bind(key, clip(f.name, 120), f.type, f.size, slot, now()).run();
          const c = await getConfig(env); c.images[slot] = "/img/" + key;
          await env.DB.prepare("INSERT INTO settings (k, v, updated) VALUES ('images',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated").bind(JSON.stringify(c.images), now()).run();
          await audit(env, auth.email, "görsel yükleme", slot + " ← " + key + " (" + f.size + " B)");
          return j({ ok: true, key, url: "/img/" + key });
        }
        if (path.startsWith("/admin/api/images/") && method === "DELETE") {
          const key = path.split("/").pop(); if (!/^[a-z0-9\-]+\.(png|jpg|webp|avif)$/.test(key)) return j({ error: "Geçersiz anahtar." }, 400);
          await env.IMAGES.delete(key); await env.DB.prepare("DELETE FROM images WHERE key = ?").bind(key).run();
          const c = await getConfig(env); for (const s of Object.keys(c.images)) if (c.images[s] === "/img/" + key) delete c.images[s];
          await env.DB.prepare("INSERT INTO settings (k, v, updated) VALUES ('images',?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v, updated=excluded.updated").bind(JSON.stringify(c.images), now()).run();
          await audit(env, auth.email, "görsel silme", key);
          return j({ ok: true });
        }
        if (path === "/admin/api/audit") return j((await env.DB.prepare("SELECT * FROM audit ORDER BY ts DESC LIMIT 200").all()).results || []);
        return j({ error: "Bulunamadı." }, 404);
      }
      if (path === "/" || path === "/health") return j({ ok: true, service: "kolayivar-admin" });
      return new Response("Bulunamadı", { status: 404, headers: SEC });
    } catch (e) {
      return j({ error: "Sunucu hatası." }, 500);
    }
  },
  async scheduled(evt, env) {
    await env.DB.prepare("DELETE FROM live WHERE ts < ?").bind(now() - 3600e3).run();
    await env.DB.prepare("DELETE FROM hits WHERE ts < ?").bind(now() - 400 * 864e5).run();
    await env.DB.prepare("DELETE FROM audit WHERE ts < ?").bind(now() - 730 * 864e5).run();
  }
};

/* ---------------- panel arayüzü (aynı kökenden servis edilir, satır içi betik yok: sıkı CSP) ---------------- */
const PANEL_HTML = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Kolayı Var · Yönetim</title><link rel="stylesheet" href="/admin/panel.css"></head>
<body><header class="top"><b>Kolayı Var</b><span>Yönetim</span><nav><button data-tab="live" class="on">Canlı</button><button data-tab="stats">Analiz</button><button data-tab="content">İçerik</button><button data-tab="images">Görseller</button><button data-tab="audit">Geçmiş</button></nav><em id="me"></em></header>
<main>
<section id="t-live" class="tab on"><div class="kpis"><div class="kpi big"><span>Şu an sitede</span><b id="l-active">–</b><small id="l-at"></small></div></div><div class="grid2"><div class="card"><h2>Hangi sayfada kaç kişi</h2><table id="l-paths"></table></div><div class="card"><h2>Son ziyaretler</h2><table id="l-recent"></table></div></div><p class="note">Yalnızca çerez ve analitik izni veren ziyaretçiler sayılır. 15 saniyede bir yenilenir.</p></section>
<section id="t-stats" class="tab"><form id="range" class="range"><label>Başlangıç <input type="date" name="from"></label><label>Bitiş <input type="date" name="to"></label><button>Uygula</button><button type="button" data-r="7">7 gün</button><button type="button" data-r="28">28 gün</button><button type="button" data-r="90">90 gün</button></form>
<div class="kpis"><div class="kpi"><span>Sayfa görüntüleme</span><b id="s-pv">–</b></div><div class="kpi"><span>Oturum</span><b id="s-ses">–</b></div><div class="kpi"><span>Yeni ziyaretçi</span><b id="s-new">–</b></div><div class="kpi"><span>Geri dönen</span><b id="s-ret">–</b></div></div>
<div class="card"><h2>Günlük görüntüleme</h2><div id="s-chart" class="chart"></div></div><div class="card"><h2>Bugün saat saat</h2><div id="s-hours" class="chart small"></div></div>
<div class="grid3"><div class="card"><h2>Trafik kaynakları</h2><table id="s-src"></table></div><div class="card"><h2>Kategoriler</h2><table id="s-cat"></table></div><div class="card"><h2>Cihaz</h2><table id="s-dev"></table></div><div class="card"><h2>Tarayıcı</h2><table id="s-br"></table></div><div class="card"><h2>Ülke</h2><table id="s-cty"></table></div><div class="card"><h2>Yaklaşık şehir</h2><table id="s-city"></table></div></div>
<div class="card"><h2>En çok ziyaret edilen sayfalar</h2><input id="s-filter" placeholder="Sayfa ara…" class="search"><table id="s-paths"></table></div><p class="note">Google arama sorguları gizlilik nedeniyle siteye iletilmez; sorgular için Search Console'u kullanın. Kaynak “Google (organik)”, Google aramasından gelen ziyaretleri gösterir.</p></section>
<section id="t-content" class="tab"><form id="cfg" class="card"><h2>Duyuru bandı</h2><label class="chk"><input type="checkbox" name="on"> Duyuruyu yayınla</label><label>Metin (en çok 220 karakter)<input name="text" maxlength="220"></label><label>Bağlantı (site içi /yol/ ya da https://)<input name="link"></label><label>Ton<select name="tone"><option value="info">Bilgi</option><option value="ok">Olumlu</option><option value="warn">Uyarı</option></select></label>
<h2>Öne çıkan araçlar (ana sayfa, sırasıyla)</h2><textarea name="featured" rows="5" placeholder="/benim-gunum/&#10;/namaz-vakitleri/"></textarea><h2>Yayından kaldırılan araçlar (bağlantıları gizlenir)</h2><textarea name="hidden" rows="4" placeholder="/ornek-arac/"></textarea><div class="row"><button>Kaydet</button><span id="cfg-msg" class="note"></span></div>
<h2>Ön izleme</h2><div id="cfg-prev" class="prev"></div></form></section>
<section id="t-images" class="tab"><form id="up" class="card"><h2>Görsel yükle</h2><label>Alan<select name="slot"></select></label><label>Dosya (PNG, JPEG, WebP, AVIF · en çok 2 MB)<input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/avif" required></label><img id="up-prev" alt="" hidden><div class="row"><button>Yükle</button><span id="up-msg" class="note"></span></div></form><div class="card"><h2>Yüklenen görseller</h2><div id="imgs" class="imgs"></div></div></section>
<section id="t-audit" class="tab"><div class="card"><h2>Yönetim işlem geçmişi</h2><table id="aud"></table></div></section>
</main><script src="/admin/panel.js"></script></body></html>`;

const PANEL_CSS = `:root{color-scheme:dark;--bg:#0c1117;--card:#151c24;--line:#26313d;--ink:#e9eef3;--lead:#9aa8b6;--acc:#ffd84d;--ok:#4ad19a;--bad:#ff6b6b}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:12px 18px;border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(12,17,23,.95);z-index:2}.top b{font-size:18px}.top span{color:var(--lead)}.top nav{display:flex;gap:4px;flex-wrap:wrap}.top em{margin-left:auto;color:var(--lead);font-style:normal;font-size:13px}
button{font:inherit;color:var(--ink);background:#1f2a35;border:1px solid var(--line);border-radius:8px;padding:8px 14px;min-height:40px;cursor:pointer}button.on,button:hover{background:var(--acc);color:#111;border-color:var(--acc)}
main{max-width:1280px;margin:auto;padding:18px}.tab{display:none}.tab.on{display:block}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin:0 0 14px}h2{font-size:14px;color:var(--lead);margin:0 0 10px;font-weight:600;text-transform:none}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:14px}.kpi{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}.kpi span{color:var(--lead);font-size:13px}.kpi b{display:block;font-size:32px;font-variant-numeric:tabular-nums}.kpi.big b{font-size:64px;color:var(--acc)}.kpi small{color:var(--lead)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}@media(max-width:900px){.grid2,.grid3{grid-template-columns:1fr}}
table{width:100%;border-collapse:collapse;font-size:14px}td{padding:6px 4px;border-bottom:1px solid var(--line);vertical-align:top}td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}td .bar{display:block;height:4px;background:var(--acc);border-radius:2px;margin-top:3px;opacity:.7}
.chart svg{width:100%;height:220px}.chart.small svg{height:140px}.chart text{fill:var(--lead);font-size:11px}.note{color:var(--lead);font-size:13px}
.range{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:14px}label{display:block;color:var(--lead);font-size:13px;margin:8px 0}input,select,textarea{display:block;width:100%;margin-top:4px;background:#0f151c;color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:9px 10px;font:inherit}.range input{width:auto}.chk{display:flex;gap:8px;align-items:center}.chk input{width:auto;margin:0}
.row{display:flex;gap:12px;align-items:center;margin-top:12px}.search{margin-bottom:8px}.prev{border:1px dashed var(--line);border-radius:10px;padding:12px}.prev .ann{padding:10px 14px;border-radius:8px;background:#1d3550}.prev .ann.warn{background:#4a3a10}.prev .ann.ok{background:#123d2b}
.imgs{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.imgs figure{margin:0;background:#0f151c;border:1px solid var(--line);border-radius:10px;padding:8px}.imgs img{width:100%;height:120px;object-fit:cover;border-radius:6px}.imgs figcaption{font-size:12px;color:var(--lead);margin:6px 0}#up-prev{max-width:260px;max-height:160px;border-radius:8px;margin-top:8px}`;

const PANEL_JS = `(function(){"use strict";
var $=function(s){return document.querySelector(s)},esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var api=function(u,o){o=o||{};o.headers=Object.assign({"x-kv-admin":"1"},o.headers||{});return fetch(u,o).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||r.status);return j})})};
var fmt=function(n){return Number(n||0).toLocaleString("tr-TR")};
function rows(el,list,total){var mx=Math.max.apply(null,list.map(function(r){return r.n}).concat([1]));$(el).innerHTML=list.length?list.map(function(r){return"<tr><td>"+esc(r.k||"—")+'<span class="bar" style="width:'+Math.round(r.n/mx*100)+'%"></span></td><td class="n">'+fmt(r.n)+"</td></tr>"}).join(""):'<tr><td class="note">Henüz veri yok.</td></tr>'}
function line(el,pts,labels){var w=800,h=200,mx=Math.max.apply(null,pts.concat([1])),n=pts.length;if(!n){$(el).innerHTML='<p class="note">Bu aralıkta veri yok.</p>';return}var xy=pts.map(function(v,i){return[(n>1?i/(n-1):0.5)*(w-40)+30,h-20-(v/mx)*(h-40)]});
$(el).innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img"><polyline fill="none" stroke="#ffd84d" stroke-width="2.5" points="'+xy.map(function(p){return p.join(",")}).join(" ")+'"/>'+xy.map(function(p,i){return'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="#ffd84d"><title>'+esc(labels[i])+": "+fmt(pts[i])+"</title></circle>"}).join("")+'<text x="2" y="14">'+fmt(mx)+'</text><text x="30" y="'+(h-4)+'">'+esc(labels[0])+'</text><text x="'+(w-80)+'" y="'+(h-4)+'">'+esc(labels[n-1])+"</text></svg>"}
function bars(el,data){var w=800,h=130,mx=Math.max.apply(null,data.concat([1]));$(el).innerHTML='<svg viewBox="0 0 '+w+' '+h+'">'+data.map(function(v,i){var bh=(v/mx)*(h-24);return'<rect x="'+(i*(w/24)+2)+'" y="'+(h-16-bh)+'" width="'+(w/24-4)+'" height="'+bh+'" fill="#4ad19a" rx="2"><title>'+i+":00 · "+v+"</title></rect>"+(i%3===0?'<text x="'+(i*(w/24)+2)+'" y="'+(h-2)+'">'+i+"</text>":"")}).join("")+"</svg>"}
document.querySelectorAll(".top nav button").forEach(function(b){b.addEventListener("click",function(){document.querySelectorAll(".top nav button").forEach(function(x){x.classList.toggle("on",x===b)});document.querySelectorAll(".tab").forEach(function(t){t.classList.toggle("on",t.id==="t-"+b.dataset.tab)});if(b.dataset.tab==="stats")loadStats();if(b.dataset.tab==="content")loadCfg();if(b.dataset.tab==="images")loadImgs();if(b.dataset.tab==="audit")loadAudit()})});
api("/admin/api/me").then(function(m){$("#me").textContent=m.email});
function loadLive(){api("/admin/api/live").then(function(d){$("#l-active").textContent=fmt(d.active);$("#l-at").textContent="Son güncelleme "+new Date(d.at).toLocaleTimeString("tr-TR");rows("#l-paths",d.byPath);$("#l-recent").innerHTML=d.recent.length?d.recent.map(function(r){return"<tr><td>"+new Date(r.ts).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})+"</td><td>"+esc(r.path)+"</td><td>"+esc(r.src)+"</td><td>"+esc([r.city,r.country].filter(Boolean).join(", "))+"</td><td>"+esc(r.device)+"</td></tr>"}).join(""):'<tr><td class="note">Henüz ziyaret yok.</td></tr>'}).catch(function(e){$("#l-at").textContent="Hata: "+e.message})}
loadLive();setInterval(function(){if(!document.hidden&&$("#t-live").classList.contains("on"))loadLive()},15000);
var today=function(o){var d=new Date(Date.now()-(o||0)*864e5+3*3600e3);return d.toISOString().slice(0,10)};var F=$("#range");F.from.value=today(27);F.to.value=today(0);
F.addEventListener("submit",function(e){e.preventDefault();loadStats()});F.querySelectorAll("[data-r]").forEach(function(b){b.addEventListener("click",function(){F.from.value=today(+b.dataset.r-1);F.to.value=today(0);loadStats()})});
var lastPaths=[];function loadStats(){api("/admin/api/stats?from="+F.from.value+"&to="+F.to.value).then(function(s){$("#s-pv").textContent=fmt(s.pv);$("#s-ses").textContent=fmt(s.sessions);$("#s-new").textContent=fmt(s.newVisitors);$("#s-ret").textContent=fmt(s.returning);
line("#s-chart",s.days.map(function(d){return d.pv}),s.days.map(function(d){return d.day}));var hrs=new Array(24).fill(0);s.hours.forEach(function(h){hrs[h.k]=h.n});bars("#s-hours",hrs);
rows("#s-src",s.sources);rows("#s-cat",s.categories);rows("#s-dev",s.devices);rows("#s-br",s.browsers);rows("#s-cty",s.countries);rows("#s-city",s.cities);lastPaths=s.paths;filterPaths()}).catch(function(e){alert(e.message)})}
function filterPaths(){var q=$("#s-filter").value.trim().toLowerCase();rows("#s-paths",lastPaths.filter(function(r){return!q||r.k.toLowerCase().indexOf(q)>-1}))}$("#s-filter").addEventListener("input",filterPaths);
var C=$("#cfg");function prev(){var on=C.on.checked;$("#cfg-prev").innerHTML=(on&&C.text.value?'<div class="ann '+esc(C.tone.value)+'">'+esc(C.text.value)+(C.link.value?" →":"")+"</div>":'<p class="note">Duyuru kapalı.</p>')+'<p class="note">Öne çıkanlar: '+esc(C.featured.value.split(/\\s+/).filter(Boolean).join(" · ")||"—")+"</p>"}C.addEventListener("input",prev);
function loadCfg(){api("/admin/api/config").then(function(c){C.on.checked=!!c.announce.on;C.text.value=c.announce.text||"";C.link.value=c.announce.link||"";C.tone.value=c.announce.tone||"info";C.featured.value=(c.featured||[]).join("\\n");C.hidden.value=(c.hidden||[]).join("\\n");prev()})}
C.addEventListener("submit",function(e){e.preventDefault();var b={announce:{on:C.on.checked,text:C.text.value,link:C.link.value,tone:C.tone.value},featured:C.featured.value.split(/\\s+/).filter(Boolean),hidden:C.hidden.value.split(/\\s+/).filter(Boolean)};
api("/admin/api/config",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify(b)}).then(function(){$("#cfg-msg").textContent="Kaydedildi. Sitede en geç 5 dakika içinde görünür."}).catch(function(e){$("#cfg-msg").textContent="Hata: "+e.message})});
var U=$("#up");["home-hero","home-banner","cat-fin","cat-calc","cat-edu","cat-pdf","cat-life","cat-tech","cat-game","cat-news","cat-space","announce"].forEach(function(s){var o=document.createElement("option");o.value=o.textContent=s;U.slot.appendChild(o)});
U.file.addEventListener("change",function(){var f=U.file.files[0],im=$("#up-prev");if(!f){im.hidden=true;return}if(f.size>2097152){$("#up-msg").textContent="Dosya 2 MB'tan büyük.";U.file.value="";return}im.src=URL.createObjectURL(f);im.hidden=false});
U.addEventListener("submit",function(e){e.preventDefault();var fd=new FormData(U);$("#up-msg").textContent="Yükleniyor…";fetch("/admin/api/images",{method:"POST",body:fd,headers:{"x-kv-admin":"1"}}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error);return j})}).then(function(){$("#up-msg").textContent="Yüklendi.";U.reset();$("#up-prev").hidden=true;loadImgs()}).catch(function(e){$("#up-msg").textContent="Hata: "+e.message})});
function loadImgs(){api("/admin/api/images").then(function(l){$("#imgs").innerHTML=l.length?l.map(function(i){return'<figure><img src="/img/'+esc(i.key)+'" alt=""><figcaption>'+esc(i.slot)+" · "+Math.round(i.size/1024)+' KB</figcaption><button data-del="'+esc(i.key)+'">Sil</button></figure>'}).join(""):'<p class="note">Görsel yok.</p>'})}
$("#imgs").addEventListener("click",function(e){var k=e.target.getAttribute("data-del");if(!k||!confirm("Bu görsel kalıcı olarak silinsin mi?"))return;api("/admin/api/images/"+encodeURIComponent(k),{method:"DELETE"}).then(loadImgs).catch(function(e){alert(e.message)})});
function loadAudit(){api("/admin/api/audit").then(function(l){$("#aud").innerHTML=l.length?l.map(function(a){return"<tr><td>"+new Date(a.ts).toLocaleString("tr-TR")+"</td><td>"+esc(a.who)+"</td><td>"+esc(a.action)+"</td><td>"+esc(a.detail)+"</td></tr>"}).join(""):'<tr><td class="note">Kayıt yok.</td></tr>'})}
})();`;
