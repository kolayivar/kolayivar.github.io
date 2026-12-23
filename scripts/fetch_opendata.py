#!/usr/bin/env python3
"""Belediye açık verilerini çeker ve doğrular (GitHub Actions'ta günlük çalışır).

  izmir   : İzmir Büyükşehir Belediyesi açık veri portalından ESHOT durak listesi
            -> data/izmir_stops.json  (en çok 7 günde bir yenilenir)
  traffic : İBB Açık Veri Portalı "İstanbul Trafik İndeksi" veri seti (günlük ortalama)
            -> data/ibb_traffic.json

Kurallar: kaynak hata verirse ya da veri doğrulamadan geçmezse mevcut dosyaya
dokunulmaz (son iyi veri korunur) ve durum alanı güncellenir; sahte veri üretilmez.
Çıkış kodu: 0 başarı / değişiklik yok, 2 kaynak 3 günden uzun süredir alınamıyor.
"""
import csv, io, json, sys, time, urllib.request, datetime as dt, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = {"ibb_traffic.json": "İBB Açık Veri Portalı · İstanbul Trafik İndeksi", "izmir_stops.json": "İzmir Büyükşehir Belediyesi Açık Veri Portalı"}
UA = {"User-Agent": "kolayivar.github.io open-data fetcher (+https://kolayivar.github.io/)"}


def get(url, timeout=40):
    last = None
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read()
        except Exception as e:  # yeniden dene
            last = e
            time.sleep(3 * (i + 1))
    raise last


def now():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def write(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def mark_fail(path, err):
    """Son iyi veriyi koru, yalnızca deneme bilgisini güncelle."""
    old = load(path) or {"ok": False, "updated": None, "source": SRC.get(path.name, ""), "rows": [], "stops": []}
    old["last_attempt"] = now()
    old["last_error"] = str(err)[:200]
    write(path, old)  # son iyi veri korunur; hiç yoksa "ulaşılamadı" durumu yazılır (sahte veri yok)
    age_h = (dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(old["updated"])).total_seconds() / 3600 if old.get("updated") else 1e9
    print(f"HATA: {err} (son iyi veri {age_h:.0f} saat önce)")
    return 2 if old.get("updated") and age_h > 72 else 0  # hiç çalışmamış kaynak için bildirim açılmaz; sayfa durumu gösterir


def izmir():
    path = ROOT / "data" / "izmir_stops.json"
    old = load(path)
    if old and old.get("updated"):
        age = dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(old["updated"])
        if age < dt.timedelta(days=7) and "--force" not in sys.argv:
            print("izmir: 7 günden yeni, atlandı"); return 0
    url = "https://openfiles.izmir.bel.tr/211488/docs/eshot-otobus-duraklari.csv"
    try:
        raw = get(url)
        text = raw.decode("utf-8-sig", errors="replace")
        if text.count(";") > text.count(","):
            rows = list(csv.reader(io.StringIO(text), delimiter=";"))
        else:
            rows = list(csv.reader(io.StringIO(text)))
        head = [h.strip().upper() for h in rows[0]]
        def col(*names):
            for n in names:
                for i, h in enumerate(head):
                    if n in h:
                        return i
            return None
        ci, cn, cl = col("DURAK_ID", "DURAKID", "DURAK ID", "ID"), col("DURAK_ADI", "DURAKADI", "ADI", "AD"), col("GECEN", "HAT")
        if ci is None or cn is None:
            raise ValueError("beklenen sütunlar yok: " + ",".join(head))
        stops, seen = [], set()
        for r in rows[1:]:
            if len(r) <= max(ci, cn):
                continue
            sid, name = r[ci].strip(), r[cn].strip()
            if not sid.isdigit() or not name or sid in seen:
                continue
            seen.add(sid)
            lines = r[cl].strip().replace("-", " ").split() if cl is not None and cl < len(r) else []
            stops.append([int(sid), name, " ".join(lines[:12])])
        if len(stops) < 1000:  # İzmir'de binlerce durak var; azsa veri bozuk say
            raise ValueError(f"durak sayısı şüpheli: {len(stops)}")
        stops.sort(key=lambda s: s[1])
        write(path, {"ok": True, "updated": now(), "source": "İzmir Büyükşehir Belediyesi Açık Veri Portalı (ESHOT otobüs durakları)", "source_url": "https://acikveri.bizizmir.com/dataset/eshot-otobus-duraklari", "license": "İzmir Büyükşehir Belediyesi Açık Veri Lisansı", "stops": stops})
        print(f"izmir: {len(stops)} durak yazıldı"); return 0
    except Exception as e:
        return mark_fail(path, e)


def traffic():
    path = ROOT / "data" / "ibb_traffic.json"
    rid = "ba47eacb-a4e1-441c-ae51-0e622d4a18e2"
    url = f"https://data.ibb.gov.tr/api/3/action/datastore_search?resource_id={rid}&limit=60&sort=trafficindexdate%20desc"
    try:
        j = json.loads(get(url))
        recs = j["result"]["records"]
        rows = []
        for r in recs:
            d = str(r.get("trafficindexdate", ""))[:10]
            dt.date.fromisoformat(d)
            mn, mx, av = r.get("minimum_traffic_index"), r.get("maximum_traffic_index"), r.get("average_traffic_index")
            if av is None or not (0 <= float(av) <= 100):
                continue
            rows.append({"d": d, "min": mn, "max": mx, "avg": round(float(av), 1)})
        if len(rows) < 5:
            raise ValueError("kayıt yok")
        rows.sort(key=lambda r: r["d"])
        latest = dt.date.fromisoformat(rows[-1]["d"])
        fresh = (dt.date.today() - latest).days <= 7
        write(path, {"ok": fresh, "updated": now(), "data_date": rows[-1]["d"], "source": "İBB Açık Veri Portalı · İstanbul Trafik İndeksi", "source_url": "https://data.ibb.gov.tr/dataset/istanbul-trafik-indeksi", "license": "İBB Açık Veri Lisansı", "note": "Günlük ortalama indeks (0–100); canlı değildir." , "rows": rows[-30:]})
        print(f"traffic: {len(rows)} gün, son tarih {latest} ({'güncel' if fresh else 'ESKİ'})"); return 0
    except Exception as e:
        return mark_fail(path, e)


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    codes = []
    if which in ("izmir", "all"):
        codes.append(izmir())
    if which in ("traffic", "all"):
        codes.append(traffic())
    sys.exit(max(codes or [0]))
