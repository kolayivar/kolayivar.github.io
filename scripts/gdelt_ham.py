#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GDELT ham dosyalarından (GKG 2.1, 15 dakikalık) Türkiye haberleri.

Arama servisi (DOC API) paylaşılan GitHub adreslerini sık sık HTTP 429 ile
reddettiği için kullanılır. Ücretsiz, anahtarsız; GDELT'e atıf ve bağlantı şarttır.
Bir haberin alınması için HEPSİ gerekir: özgün dili Türkçe, Türkiye yayıncısı,
Türkiye'de bir yerden söz etmesi, yayıncının bildirdiği yayın saati (en çok 6 saat
önce), okunur bir başlık. Saati bilinmeyen haber alınmaz: eski olabilir."""
import html, io, re, urllib.error, urllib.request, zipfile
from datetime import datetime, timedelta, timezone

KOK = "http://data.gdeltproject.org/gdeltv2/"   # GDELT'in kendi listesindeki adres
UA = "kolayivar.github.io-news-bot/1.0 (+https://kolayivar.github.io/)"
DOSYA, DENEME, EN_COK = 8, 16, 60 * 1024 * 1024
PENCERE = timedelta(hours=6)
YAYIN = {"sondakika.com", "haberaktuel.com", "haberport.com", "turktime.com", "haberler.com", "hurriyet.com.tr", "ensonhaber.com", "haber7.com",
         "yenisafak.com", "haberturk.com", "cnnturk.com", "ahaber.com", "t24.com.tr", "bianet.org", "trthaber.com", "denizhaber.com"}
ILAN = re.compile(r"resm[iî][-_]?ilan|/ilan(lar)?/|foto-?galeri|/galeri|/video|/astroloji|/burc", re.I)
EK = re.compile(r"\s+[-–|]\s+[^-–|]*(haber|gazete|son dakika|\.com)[^|]*$", re.I)
BOZUK = str.maketrans("ÝýÞþÐð", "İıŞşĞğ")   # Windows-1254 sayfanın Latin-1 okunması: yalnızca bu altı harf değişir


def baslik(s):
    s = re.sub(r"\s+", " ", html.unescape(s or "")).strip().translate(BOZUK)
    while EK.search(s) and len(EK.sub("", s)) >= 20:
        s = EK.sub("", s).strip()
    return s


def alan(extra, ad):
    m = re.search(rf"<{ad}>(.*?)</{ad}>", extra)
    return m.group(1) if m else ""


def satir(r, simdi):
    """GKG satırı -> haber ya da (None, neden)."""
    if len(r) < 27: return None, "biçim"
    if "srclc:tur" not in r[25]: return None, "dil"
    dom, url = r[3].lower(), r[4]
    if not (dom.endswith(".tr") or dom in YAYIN): return None, "yayıncı"
    if not re.match(r"https?://[^\s\"'<>]+$", url) or ILAN.search(url): return None, "ilan/galeri"
    if "#TU#" not in r[9] + r[10]: return None, "Türkiye değil"
    ts = alan(r[26], "PAGE_PRECISEPUBTIMESTAMP")
    try: t = datetime.strptime(ts, "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
    except ValueError: return None, "saat yok"
    if not simdi - PENCERE < t <= simdi + timedelta(minutes=5): return None, "eski"
    b = baslik(alan(r[26], "PAGE_TITLE")); harf = [c for c in b if c.isalpha()]
    if len(b) < 20 or len(b.split()) < 4 or "\ufffd" in b or sum(c.isupper() for c in harf) > .7 * len(harf): return None, "başlık"
    return {"title": b[:220], "url": url, "domain": dom, "date": t.strftime("%Y%m%dT%H%M%SZ"), "lang": "Turkish"}, None


def sec(satirlar, simdi, en_cok=30, site_basi=4):
    """Yeniden eskiye; aynı adres ya da çok benzeyen başlık bir kez, bir yayıncıdan en çok dört haber."""
    neden, aday = {}, []
    for r in satirlar:
        h, n = satir(r, simdi)
        if h: aday.append(h)
        else: neden[n] = neden.get(n, 0) + 1
    out, urls, izler, say = [], set(), [], {}
    for h in sorted(aday, key=lambda x: x["date"], reverse=True):
        iz = {w[:5] for w in re.findall(r"\w{4,}", h["title"].lower())}
        if h["url"] in urls or any(len(iz & o) >= .6 * max(1, min(len(iz), len(o))) for o in izler): neden["tekrar"] = neden.get("tekrar", 0) + 1; continue
        if say.get(h["domain"], 0) >= site_basi: neden["yayıncı sınırı"] = neden.get("yayıncı sınırı", 0) + 1; continue
        urls.add(h["url"]); izler.append(iz); say[h["domain"]] = say.get(h["domain"], 0) + 1; out.append(h)
        if len(out) >= en_cok: break
    return out, neden


def coz(ham, isaret="srclc:tur"):
    with zipfile.ZipFile(io.BytesIO(ham)) as z:   # ZIP kendi sağlama toplamını denetler; yarım inen dosya hata verir
        i = z.infolist()[0]
        if i.file_size > EN_COK * 2: raise ValueError("dosya beklenenden büyük")
        return [l.split("\t") for l in z.read(i).decode("utf-8", "replace").split("\n") if l and (not isaret or isaret in l)]


def indir(url, sure=60):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=sure) as r:
        b = r.read(EN_COK + 1)
    if len(b) > EN_COK: raise ValueError("dosya beklenenden büyük")
    return b


# ---- İngilizce bölümler: konu, güvenilir yayıncının kendi adres bölümünden okunur (…/technology/…); tema tahmini yapılmaz ----
EN_YAYIN = set("""bbc.com bbc.co.uk reuters.com apnews.com theguardian.com aljazeera.com cnn.com cbsnews.com nbcnews.com abcnews.go.com npr.org france24.com dw.com euronews.com news.sky.com independent.co.uk
cnbc.com cbc.ca abc.net.au straitstimes.com channelnewsasia.com thehindu.com japantimes.co.jp scmp.com upi.com politico.eu time.com usatoday.com irishtimes.com rte.ie thenationalnews.com arabnews.com rnz.co.nz globalnews.ca
arstechnica.com theverge.com wired.com techcrunch.com engadget.com zdnet.com phys.org techxplore.com medicalxpress.com sciencedaily.com newscientist.com livescience.com space.com scientificamerican.com eurekalert.org
espn.com espn.co.uk skysports.com marketwatch.com fortune.com business-standard.com insideclimatenews.org carbonbrief.org mongabay.com news.mongabay.com statnews.com healthline.com""".split())
HEP = {"teknoloji": "arstechnica.com theverge.com wired.com techcrunch.com engadget.com zdnet.com techxplore.com", "bilim": "phys.org sciencedaily.com newscientist.com livescience.com space.com scientificamerican.com eurekalert.org",
       "saglik": "medicalxpress.com statnews.com healthline.com", "cevre": "insideclimatenews.org carbonbrief.org mongabay.com news.mongabay.com", "spor": "espn.com espn.co.uk skysports.com", "ekonomi": "marketwatch.com fortune.com cnbc.com business-standard.com"}
HEP = {d: k for k, v in HEP.items() for d in v.split()}
BOLUM = [("spor", r"sports?|football|soccer|cricket|tennis|golf|olympics|nba|nfl"), ("cevre", r"environment|climate(-change)?|climate-environment|weather"), ("bilim", r"science|space|science-environment|science_and_environment"), ("teknoloji", r"tech|technology|sci-tech|ai|cybersecurity"),
         ("saglik", r"health|wellness|medical"), ("ekonomi", r"business|economy|markets?|money|finance"), ("dunya", r"world|international|global|asia|europe|africa|middle-?east|americas|us-news|world-news")]
AY = "jan feb mar apr may jun jul aug sep oct nov dec".split()


def konu(dom, url):
    if dom in HEP: return HEP[dom]
    p = [x for x in url.split("/", 3)[-1].lower().split("/")[:-1] if x][:4]
    for k, r in BOLUM:
        if any(re.fullmatch(r, x) for x in p): return k
    return None


def satir_en(r, simdi):
    if len(r) < 27: return None, "biçim"
    dom, url = r[3].lower(), r[4]
    if dom not in EN_YAYIN: return None, "yayıncı"
    if not re.match(r"https?://[^\s\"'<>]+$", url) or re.search(r"/(live|video|videos|gallery|pictures|podcasts?|opinion|commentisfree|commentary|horoscopes?|crosswords?|sponsored|deals|coupons)/", url): return None, "tür"
    k = konu(dom, url)
    if not k: return None, "konu yok"
    ts = alan(r[26], "PAGE_PRECISEPUBTIMESTAMP")
    try: t = datetime.strptime(ts, "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
    except ValueError:   # saat yoksa yalnızca adresinde bugünün ya da dünün tarihi olan haber alınır; zamanı GDELT'in ilk gördüğü andır
        m = re.search(r"/(20\d\d)[/-](\d\d|[a-z]{3})[/-](\d\d)[/-]", url.lower())
        if not m: return None, "saat yok"
        ay = AY.index(m[2]) + 1 if m[2] in AY else int(m[2]) if m[2].isdigit() else 0
        if (int(m[1]), ay, int(m[3])) not in {(d.year, d.month, d.day) for d in (simdi, simdi - timedelta(hours=8))}: return None, "eski"
        t = datetime.strptime(r[1], "%Y%m%d%H%M%S").replace(tzinfo=timezone.utc)
    if not simdi - PENCERE_EN < t <= simdi + timedelta(minutes=5): return None, "eski"
    b = re.sub(r"\s+[|–-]\s+[^|–-]{2,40}$", "", re.sub(r"\s+", " ", html.unescape(alan(r[26], "PAGE_TITLE")))).strip()
    b = re.sub(r"^([^|]{2,24}) \| (?=\S)", lambda m: "" if re.sub(r"\W", "", m[1].lower())[:6] in dom.replace("-", "") else m[0], b)
    if len(b) < 20 or len(b.split()) < 4 or "\ufffd" in b: return None, "başlık"
    return {"title": b[:220], "url": url, "domain": dom, "date": t.strftime("%Y%m%dT%H%M%SZ"), "lang": "English", "k": k}, None


PENCERE_EN = timedelta(hours=24)


def bolumler(simdi=None, al=indir, yaz=print, dosya=32, onceki=None):
    """{bölüm: haberler} ya da hiçbir dosya okunamazsa None."""
    simdi = simdi or datetime.now(timezone.utc); t = simdi.replace(minute=simdi.minute // 15 * 15, second=0, microsecond=0)
    out, okunan, hata, neden, gor = {}, 0, 0, {}, set()
    for i in range(dosya + 6):
        d = t - timedelta(minutes=15 * i)
        try: rows = coz(al(KOK + d.strftime("%Y%m%d%H%M00") + ".gkg.csv.zip"), None)
        except (OSError, ValueError, zipfile.BadZipFile): hata += 1; continue
        okunan += 1
        for r in rows:
            h, n = satir_en(r, simdi)
            if not h: neden[n] = neden.get(n, 0) + 1; continue
            iz = re.sub(r"\W+", "", h["title"].lower())[:60]
            if iz in gor or h["url"] in gor: continue
            gor |= {iz, h["url"]}; out.setdefault(h.pop("k"), []).append(h)
        if okunan >= dosya: break
    for k, v in (onceki or {}).items():   # önceki çalışmanın aynı yöntemle seçilmiş, süresi dolmamış haberleri korunur
        for h in v:
            iz = re.sub(r"\W+", "", h["title"].lower())[:60]
            if h["domain"] in EN_YAYIN and konu(h["domain"], h["url"]) == k and iz not in gor and h["url"] not in gor and datetime.strptime(h["date"], "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc) > simdi - PENCERE_EN:
                gor |= {iz, h["url"]}; out.setdefault(k, []).append(dict(h))
    if not okunan: yaz("⚠️ GDELT İngilizce ham dosyaları okunamadı"); return None
    for k in out:
        say, l = {}, []
        for h in sorted(out[k], key=lambda x: x["date"], reverse=True):
            if say.get(h["domain"], 0) < 4: say[h["domain"]] = say.get(h["domain"], 0) + 1; l.append(h)
        out[k] = l[:30]
    yaz(f"GDELT ham (İngilizce): {okunan} dosya, bölümler {({k: len(v) for k, v in out.items()})}. Elenen: {neden}. Ulaşılamayan: {hata}"); return out


def turkiye(simdi=None, al=indir, yaz=print):
    """(haberler, en yeni dosyanın saati) ya da hiçbir dosya okunamazsa (None, None)."""
    simdi = simdi or datetime.now(timezone.utc); t = simdi.replace(minute=simdi.minute // 15 * 15, second=0, microsecond=0)
    satirlar, okunan, yeni, hata = [], 0, None, {}
    for i in range(DENEME):   # GDELT listesi, dosyayı yüklenmeden önce duyurabiliyor: listeye güvenmeyip geriye doğru gerçek dosya aranır
        d = t - timedelta(minutes=15 * i)
        try: satirlar += coz(al(KOK + d.strftime("%Y%m%d%H%M00") + ".translation.gkg.csv.zip"))
        except urllib.error.HTTPError as e: hata[f"HTTP {e.code}"] = hata.get(f"HTTP {e.code}", 0) + 1; continue
        except (OSError, ValueError, zipfile.BadZipFile) as e: k = type(e).__name__; hata[k] = hata.get(k, 0) + 1; continue
        okunan += 1; yeni = yeni or d
        if okunan >= DOSYA: break
    if not okunan: yaz(f"⚠️ GDELT ham dosyası okunamadı: {hata}"); return None, None
    l, neden = sec(satirlar, simdi); yaz(f"GDELT ham: {okunan} dosya, en yenisi {yeni:%H:%M} UTC, {len(satirlar)} Türkçe kayıt, {len(l)} haber. Elenen: {neden}. Ulaşılamayan: {hata or 'yok'}")
    return l, yeni
