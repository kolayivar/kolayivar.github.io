"""30 günlük yaşam özelliğinin sayfaları (TR + uygun olanlarda EN). build_new_apps.py tarafından kullanılır.
Kişisel veriler tarayıcıda kalır; canlı veriler kaynağıyla ve güncelleme zamanıyla gösterilir; bağlantı
merkezlerindeki adresler resmî kurumların kendi sitelerinden doğrulanmıştır (Aralık 2026)."""
import html

CATS = {"life": (("Günlük Yaşam", "/gunluk-yasam-kategori/"), ("Daily Life", "/en/daily-life/")),
        "fin": (("Finans ve Para", "/finans-ve-para/"), ("Finance & Money", "/en/finance-and-money/")),
        "edu": (("Eğitim ve Sınav", "/egitim-ve-sinav/"), ("Education & Exams", "/en/education-and-exams/"))}
V = "?v=3"
ENGINE = ["/apps/life-engine.js" + V, "/apps/life-apps.js?v=3"]
CUSTOM = ENGINE + ["/apps/life-custom.js" + V]
H = {"tr": ("Nasıl kullanılır?", "Nasıl çalışır?", "Sınırlar ve gizlilik", "Sık sorulanlar"), "en": ("How to use it", "How it works", "Limits and privacy", "Frequently asked questions")}
E = lambda s: html.escape(s, quote=True)


def art(l, steps, how, lim, extra=""):
    h = H[l]
    return (f'<article><h2>{h[0]}</h2><ol class="kv-steps">' + "".join(f"<li>{s}</li>" for s in steps) + "</ol>"
            f"<h2>{h[1]}</h2><p>{how}</p>{extra}<h2>{h[2]}</h2><p>{lim}</p></article>")


PAGES = []


def add(slug_tr, slug_en, cat, icon, js, tr, en=None):
    for l, d, slug, alt in (("tr", tr, slug_tr, slug_en), ("en", en, slug_en, slug_tr)):
        if d is None:
            continue
        PAGES.append(dict(lang=l, slug=slug, alt=alt or "en", tronly=alt is None, icon=icon, cat=CATS[cat][0 if l == "tr" else 1], title=d["title"], h1=d["h1"],
                          desc=d["desc"], lede=d["lede"], main=d["main"], js=js, faq=(H[l][3], d["faq"]), art=art(l, d["steps"], d["how"], d["lim"], d.get("extra", ""))))


def engine(id_):
    return f'<div id="life-{id_}" class="life-mount"></div>'


def links(groups, note=""):
    """Bağlantı merkezi: [(başlık, [(ad, url, açıklama)])]"""
    out = '<div class="hub">' + (f'<p class="hub-note">{note}</p>' if note else "")
    for title, items in groups:
        out += f'<section class="hub-group"><h2>{E(title)}</h2><ul class="hub-list">' + "".join(
            f'<li><a href="{E(u)}" target="_blank" rel="noopener">{E(n)}<span aria-hidden="true">↗</span></a><small>{E(d)}</small></li>' for n, u, d in items) + "</ul></section>"
    return out + "</div>"


def city_sel(id_, l):
    return f'<label class="lf-inline-label" for="{id_}">{"Şehir" if l == "tr" else "City"}</label> <select id="{id_}" class="city-sel"></select>'


# ============================================================ A. GÜNLÜK YAŞAM VE CANLI BİLGİ
def myday(l):
    t = {"tr": dict(wx="Hava", pr="Sıradaki namaz vakti", up="Yaklaşanlar (14 gün)", fav="Favori araçlarım", note="Günün notu", nph="Bugün aklında tutmak istediğin bir şey…", of="Bugün ne giysem?", cust="Kartları özelleştir"),
         "en": dict(wx="Weather", pr="Next prayer time", up="Coming up (14 days)", fav="My favourite tools", note="Note for today", nph="Something to remember today…", of="What to wear today", cust="Customise cards")}[l]
    return (f'<div id="myday" class="md"><header class="md-head"><div><p id="md-hello" class="md-hello"></p><p id="md-date" class="md-date"></p></div><div>{city_sel("md-city", l)}</div></header>'
            f'<details class="md-cust"><summary>{t["cust"]}</summary><div id="md-prefs" class="md-prefs"></div></details>'
            f'<div class="md-grid">'
            f'<section class="md-card c-wx" data-card="weather"><h2>{t["wx"]}</h2><div id="md-wx" aria-live="polite"></div><p id="md-wx-st" class="lv-stamp"></p></section>'
            f'<section class="md-card c-of" data-card="outfit"><h2>{t["of"]}</h2><div id="md-outfit"></div><a class="md-more" href="{"/bugun-ne-giysem/" if l == "tr" else "/en/what-to-wear/"}">{"Ayrıntılı öneri" if l == "tr" else "More detail"} →</a></section>'
            + (f'<section class="md-card c-pr" data-card="prayer"><h2>{t["pr"]}</h2><div id="md-prayer" aria-live="polite"></div><p id="md-pr-st" class="lv-stamp"></p><a class="md-more" href="/namaz-vakitleri/">Günün tüm vakitleri →</a></section>' if l == "tr" else
               f'<section class="md-card c-pr" data-card="prayer"><h2>{t["pr"]}</h2><div id="md-prayer" aria-live="polite"></div><p id="md-pr-st" class="lv-stamp"></p></section>')
            + f'<section class="md-card c-up" data-card="upcoming"><h2>{t["up"]}</h2><div id="md-up"></div></section>'
            f'<section class="md-card c-fav" data-card="favs"><h2>{t["fav"]}</h2><div id="md-favs"></div></section>'
            f'<section class="md-card c-note" data-card="note"><h2>{t["note"]}</h2><textarea id="md-note" rows="4" placeholder="{t["nph"]}" aria-label="{t["note"]}"></textarea></section>'
            f"</div></div>")
add("benim-gunum", "en/my-day", "life", "☀️", CUSTOM,
 dict(title="Benim Günüm: Hava, Namaz Vakti, Ödemeler ve Hatırlatmalar Tek Ekranda | Kolayı Var", h1="Benim Günüm",
      desc="Şehrinin hava durumu, sıradaki namaz vakti, yaklaşan ödeme ve doğum günleri, favori araçların ve günün notu tek ekranda. Kartları kendine göre seç; veriler cihazında kalır.",
      lede="Günün başında bakacağın tek sayfa: hava ve giyim önerisi, sıradaki vakit, yaklaşan ödemeler, doğum günleri ve favori araçların.", main=myday("tr"),
      steps=["Şehrini seç; hava ve namaz vakitleri o şehre göre gelir.", "Ödeme takvimi, aile takvimi, abonelikler, araç ve ev stok araçlarına tarih ekledikçe önümüzdeki 14 gün burada toplanır.", "“Kartları özelleştir”den görmek istemediğin kartları kapat; tercihin bu cihazda saklanır."],
      how="Hava verisi MET Norway'den yarım saatte bir, namaz vakitleri AlAdhan servisinden Diyanet hesaplama yöntemiyle günde birkaç kez otomatik yenilenir. Sayfa açık kaldıkça veriler kendiliğinden güncellenir; bağlantı koparsa son başarılı veri tarihiyle birlikte “eski” olarak gösterilir ve arka arkaya artan aralıklarla yeniden denenir. Yaklaşanlar listesi sitedeki diğer günlük araçlara bu cihazda kaydettiğin tarihlerden hesaplanır.",
      lim="Hiçbir kişisel bilgi sunucuya gönderilmez; yalnızca seçtiğin şehrin koordinatı hava servisine iletilir. Tarayıcı verilerini silersen notların ve tercihlerin de silinir. Hava tahminleri değişebilir.",
      faq=[("Yaklaşanlar neden boş?", "Liste, Ödeme Takvimi, Aile Takvimi, Abonelik Takibi, Araç Bakım Takibi ve Ev Stok gibi araçlara bu cihazda eklediğin tarihlerden oluşur. Bu araçlara bir tarih eklediğinde burada görünür."),
           ("Veriler ne sıklıkla yenileniyor?", "Hava yarım saatte bir, namaz vakitleri günde birkaç kez yenilenir. Sayfa arka planda kaldığında istek gönderilmez; sekmeye döndüğünde veri eskiyse hemen yenilenir."),
           ("Başka cihazda da görebilir miyim?", "Veriler yalnızca bu tarayıcıda tutulur. Her aracın “Veri ve yedek” bölümünden yedek alıp diğer cihazda geri yükleyebilirsin.")]),
 dict(title="My Day: Weather, Reminders, Payments and Favourites on One Screen", h1="My Day",
      desc="Your city's weather with what to wear, upcoming payments and birthdays, your favourite tools and a note for the day on one screen. Choose your cards; data stays on your device.",
      lede="The one page to check each morning: weather and what to wear, upcoming payments, birthdays and your favourite tools.", main=myday("en"),
      steps=["Choose your city for the weather.", "Dates you add to the payment, family, subscription, car and pantry tools appear here for the next 14 days.", "Use “Customise cards” to hide cards you do not need; your choice is saved on this device."],
      how="Weather comes from MET Norway every 30 minutes and refreshes automatically while the page is open. If the connection drops, the last successful data is shown with its time and marked as out of date, and the page retries at increasing intervals. The coming-up list is built from dates you saved in the site's other daily tools on this device.",
      lim="No personal data is sent anywhere; only your chosen city's coordinates go to the weather service. Clearing your browser data also deletes your notes and preferences. Forecasts can change.",
      faq=[("Why is “Coming up” empty?", "It is built from dates you add on this device to tools such as the Payment Calendar, Family Calendar, Subscription Tracker, Car Maintenance and Pantry Tracker."),
           ("How often does it refresh?", "Weather every 30 minutes. Nothing is requested while the tab is in the background; when you come back, stale data is refreshed straight away."),
           ("Can I see it on another device?", "Data stays in this browser. Use each tool's “Data and backup” section to export and restore on another device.")]))


def prayer_main():
    return (f'<div id="prayer" class="box pr-box"><div class="pr-top">{city_sel("pr-city", "tr")}<label class="lf-check"><input type="checkbox" id="pr-notify"> Sayfa açıkken vakitten 10 dakika önce bildir</label></div>'
            '<div id="pr-today" aria-live="polite"><p class="note">Vakitler yükleniyor…</p></div><p id="pr-stamp" class="lv-stamp"></p></div>'
            '<section class="box"><h2>Bu ayın imsakiyesi</h2><div id="pr-month" class="pr-month"></div></section>')
add("namaz-vakitleri", None, "life", "🕌", CUSTOM,
 dict(title="Namaz Vakitleri: 81 İl İçin Bugün ve Aylık İmsakiye | Kolayı Var", h1="Namaz Vakitleri",
      desc="81 il için bugünün imsak, güneş, öğle, ikindi, akşam ve yatsı vakitleri; sıradaki vakte kalan süre ve aylık imsakiye. Diyanet hesaplama yöntemiyle otomatik güncellenir.",
      lede="Şehrini seç; bugünün vakitlerini, sıradaki vakte kalan süreyi ve ayın tamamını gör. Vakitler her gün kendiliğinden güncellenir.", main=prayer_main(),
      steps=["Listeden şehrini seç; seçimin bu cihazda hatırlanır.", "Sıradaki vakit ve kalan süre otomatik güncellenir; sayfa açıkken vakitten 10 dakika önce bildirim almak için kutuyu işaretle.", "Aşağıda bu ayın tüm vakitlerini (imsakiye) görebilirsin."],
      how="Vakitler AlAdhan namaz vakti servisinden, Diyanet İşleri Başkanlığı'nın hesaplama yöntemi (yöntem 13) seçilerek il merkezi için alınır ve Türkiye saatine göre gösterilir. Şehir adıyla sorgu başarısız olursa servis il merkezinin koordinatlarıyla ikinci kez sorgulanır. Günlük vakitler altı saatte bir, aylık takvim ayda bir yenilenir; bağlantı yoksa son alınan vakitler tarihiyle birlikte gösterilir.",
      lim="Bu bir hesaplamadır; Diyanet'in yayımladığı resmî takvimle birkaç dakikalık fark olabilir ve ilçeler il merkezinden farklıdır. Kesin vakit için Diyanet İşleri Başkanlığı'nın resmî vakit sayfasını esas al. Bildirim yalnızca bu sayfa açıkken çalışır.",
      faq=[("Vakitler Diyanet ile aynı mı?", "Diyanet'in hesaplama yöntemi kullanılıyor, ancak resmî takvim bazı ek düzeltmeler içerebildiği için 1–2 dakikalık farklar görülebilir. İbadet için resmî Diyanet takvimini esas almanı öneririz."),
           ("Hangi konum için hesaplanıyor?", "Seçtiğin ilin merkezi için. İlçeler arasında birkaç dakikalık fark olabilir."), ("Bildirim neden gelmedi?", "Tarayıcı bildirim iznini vermiş olman ve sayfanın açık olması gerekir. Sayfa kapalıyken bildirim gönderilmez.")]))


def wear(l):
    ev = {"tr": [("gunluk", "Günlük"), ("is", "İş"), ("spor", "Spor"), ("gezi", "Gezi"), ("ozel", "Özel gün")], "en": [("gunluk", "Everyday"), ("is", "Work"), ("spor", "Exercise"), ("gezi", "Day out"), ("ozel", "Special occasion")]}[l]
    lab = "Etkinlik" if l == "tr" else "Occasion"
    return (f'<div id="wear" class="box wr"><div class="pr-top">{city_sel("wr-city", l)} <label class="lf-inline-label" for="wr-event">{lab}</label> <select id="wr-event">' + "".join(f'<option value="{k}">{v}</option>' for k, v in ev) + "</select></div>"
            f'<div class="wr-grid"><div id="wr-now" aria-live="polite"></div><div><div id="wr-out"></div><p id="wr-tip" class="wr-tip"></p></div></div><p id="wr-stamp" class="lv-stamp"></p></div>')
add("bugun-ne-giysem", "en/what-to-wear", "life", "🧥", CUSTOM,
 dict(title="Bugün Ne Giysem? Hava Durumuna Göre Kıyafet Önerisi | Kolayı Var", h1="Bugün Ne Giysem?",
      desc="Şehrindeki gerçek sıcaklığa, yağışa, rüzgâra ve UV'ye göre bugün ne giymen gerektiğini söyler; iş, spor, gezi ve özel gün için kombin ipuçları. Veri otomatik güncellenir.",
      lede="Gerçek hava verisine göre bugün kat kat mı, yağmurluk mu, şapka mı gerektiğini gör; etkinliğine göre ipucu al.", main=wear("tr"),
      steps=["Şehrini ve gideceğin etkinliği seç.", "Hissedilen sıcaklığa göre katmanları, yağmur, rüzgâr ve UV'ye göre ekleri gör.", "Kombin renklerini seçmek için Kıyafet Renk Uyumu aracına geçebilirsin."],
      how="Önümüzdeki 12 saatin MET Norway tahmini alınır; rüzgâr soğutması kaba bir düzeltmeyle hissedilen sıcaklığa yansıtılır. Öneriler şu eşiklere dayanır: 0° altı, 0–7°, 7–14°, 14–20°, 20–27° ve 27° üstü. 1 mm'nin üzerindeki yağış, 29 km/sa üzerindeki rüzgâr, 8°'den büyük gün içi fark ve 6 ve üzeri UV için ayrıca uyarı verilir. Veri yarım saatte bir kendiliğinden yenilenir.",
      lim="Öneriler genel rehberdir; üşümeye ya da sıcağa duyarlılığın kişiden kişiye değişir. Tahmin değişebilir. Konumun yalnızca il merkezi düzeyinde kullanılır ve kaydedilmez.",
      faq=[("Hissedilen sıcaklık nasıl hesaplanıyor?", "Rüzgâr 18 km/sa'yi aştığında hava sıcaklığından rüzgâr hızına bağlı bir düzeltme düşülür. Bu, resmî “hissedilen” değerinin basitleştirilmiş bir yaklaşımıdır."),
           ("Neden şemsiye öneriyor?", "Önümüzdeki 12 saatte toplam 1 mm ve üzeri yağış ya da yağmur/sağanak simgesi bekleniyorsa şemsiye önerilir.")],
      extra='<p>Renkleri uyumlu bir kombin için <a href="/kiyafet-renk-uyumu/">Kıyafet Renk Uyumu</a>, ayrıntılı tahmin için <a href="/hava-durumu/">Hava Durumu</a> sayfasına bakabilirsin.</p>'),
 dict(title="What to Wear Today: Outfit Advice From the Real Weather", h1="What to Wear Today",
      desc="Tells you what to wear today from the real temperature, rain, wind and UV in your city, with tips for work, exercise, a day out and special occasions. Updates automatically.",
      lede="See whether you need layers, a rain jacket or a hat today, based on the real forecast, with tips for your plans.", main=wear("en"),
      steps=["Choose your city and occasion.", "See layers for the feels-like temperature and extras for rain, wind and UV.", "Use the Outfit Colour Matcher to choose colours."],
      how="The next 12 hours of the MET Norway forecast are used; wind chill is applied as a rough adjustment. Advice uses these bands: below 0°, 0–7°, 7–14°, 14–20°, 20–27° and above 27°. Extra notes appear for more than 1 mm of rain, wind above 29 km/h, a daily range above 8° and UV of 6 or more. Data refreshes every 30 minutes.",
      lim="Advice is a general guide; everyone feels cold and heat differently. Forecasts can change. Only city-centre coordinates are used and nothing is stored.",
      faq=[("How is “feels like” worked out?", "When the wind is above 18 km/h, a wind-based adjustment is subtracted from the air temperature. It is a simplified approximation."),
           ("Why does it suggest an umbrella?", "If 1 mm or more of rain, or a rain/shower symbol, is expected in the next 12 hours.")],
      extra='<p>For matching colours try the <a href="/en/outfit-color-matcher/">Outfit Colour Matcher</a>; for the full forecast see <a href="/en/weather/">Weather</a>.</p>'))

# --- 2) Akaryakıt
add("akaryakit-fiyatlari", None, "fin", "⛽", ENGINE,
 dict(title="Akaryakıt Fiyatları ve Kişisel Yakıt Defteri: Resmî Kaynaklar | Kolayı Var", h1="Akaryakıt Fiyat Merkezi",
      desc="Benzin, motorin ve LPG fiyatları için dağıtıcı şirketlerin ve EPDK'nın resmî sayfaları; ödediğin fiyatları kaydedip kendi tüketimini (L/100 km) ve aylık yakıt harcamanı hesaplayan defter.",
      lede="Güncel pompa fiyatı için resmî kaynaklara git, ödediğin fiyatları kaydet; tüketimin ve harcaman kendi kayıtlarından hesaplansın.",
      main='<div class="hub-alert"><b>Canlı fiyat neden yok?</b> Akaryakıt fiyatlarını il il, ücretsiz ve izinli olarak sunan resmî bir açık veri servisi bulunmuyor. Tahmini fiyat uydurmak yerine aşağıda firmaların kendi fiyat sayfalarına bağlantı veriyoruz. Fiyatı kaydettiğin anda o kayıt senin defterinde tarihiyle saklanır.</div>'
           + links([("Resmî fiyat kaynakları", [("EPDK — Enerji Piyasası Düzenleme Kurumu", "https://www.epdk.gov.tr/", "Akaryakıt piyasasını düzenleyen kurum; fiyat bültenleri ve duyurular."),
                    ("Petrol Ofisi", "https://www.petrolofisi.com.tr/akaryakit-fiyatlari", "İl ve ilçe seçerek güncel pompa fiyatları."), ("Opet", "https://www.opet.com.tr/akaryakit-fiyatlari", "İl seçerek benzin, motorin ve otogaz fiyatları."),
                    ("Shell Türkiye", "https://www.shell.com.tr/", "Shell istasyonları ve fiyat bilgisi."), ("Aytemiz", "https://www.aytemiz.com.tr/", "Aytemiz istasyonları ve fiyat bilgisi."),
                    ("TotalEnergies Türkiye", "https://www.totalenergies.com.tr/", "TotalEnergies istasyonları ve fiyatlar.")])])
           + '<h2 class="sec-h">Kişisel yakıt defterim</h2>' + engine("yakit"),
      steps=["Güncel fiyat için kullandığın firmanın resmî fiyat sayfasını aç ve ilini seç.", "Her yakıt alımında litre fiyatını, litreyi ve kilometreyi deftere yaz; depoyu doldurduysan işaretle.", "İki dolu depo arasında gerçek tüketimin (L/100 km), son 30 günlük harcaman ve son ödediğin fiyatlar hesaplanır."],
      how="Fiyat bağlantıları dağıtıcı şirketlerin kendi sayfalarına gider; pompa fiyatları ile ve ilçeye göre değişebildiği için en doğru kaynak bunlardır. Tüketim, iki “depoyu doldurdum” kaydı arasında alınan toplam litrenin kat edilen kilometreye bölünmesiyle bulunur (tam depo yöntemi).",
      lim="Defterdeki her sayı senin girdiğin kayıttır; güncel pompa fiyatı değildir ve bunu sayfada açıkça belirtiriz. Kayıtlar yalnızca bu tarayıcıda saklanır. Firma sayfalarının adresleri değişebilir; bozuk bir bağlantı görürsen bildirmen yeterli.",
      faq=[("Neden burada güncel benzin fiyatı yazmıyor?", "Ücretsiz, izinli ve il bazında güncel fiyat veren resmî bir açık veri servisi yok. Firmaların sayfalarını kopyalamak hem izinsiz hem de hataya açık olurdu. Bu yüzden resmî sayfalara bağlantı veriyoruz."),
           ("Tüketim nasıl hesaplanıyor?", "Tam depo yöntemiyle: iki tam doldurma arasında aldığın litreler, aradaki kilometreye bölünür ve 100 ile çarpılır.")]))

# --- 3) Yol ve trafik
add("yol-trafik-durumu", None, "life", "🚦", CUSTOM,
 dict(title="Yol ve Trafik Durumu: Resmî Canlı Haritalar ve İstanbul Trafik İndeksi | Kolayı Var", h1="Yol ve Trafik Durumu",
      desc="Büyükşehirlerin ve Karayolları'nın resmî canlı trafik ve yol durumu sayfaları; İBB açık verisinden günlük İstanbul trafik indeksi. Veri otomatik çekilir, güncel değilse açıkça belirtilir.",
      lede="Canlı trafik için resmî haritalara tek yerden ulaş; İstanbul'un günlük trafik indeksini İBB açık verisinden gör.",
      main='<section class="box"><h2>İstanbul günlük trafik indeksi</h2><div data-feed="/data/ibb_traffic.json" data-maxage="192" data-render="traffic"><p class="note">Yükleniyor…</p></div><p class="lv-stamp"></p></section>'
           + links([("Canlı trafik ve yol durumu (resmî)", [("Karayolları Genel Müdürlüğü", "https://www.kgm.gov.tr/", "Şehirlerarası yol durumu, yol çalışmaları ve kapalı yollar."),
                    ("Emniyet Genel Müdürlüğü Trafik", "https://www.trafik.gov.tr/", "Trafik duyuruları ve uyarılar."), ("İBB Ulaşım Yönetim Merkezi", "https://uym.ibb.gov.tr/", "İstanbul canlı trafik yoğunluk haritası ve kameralar."),
                    ("İBB CepTrafik", "https://apps.apple.com/tr/app/ibb-ceptrafik/id487589397", "İstanbul'un resmî canlı trafik uygulaması (iOS; Android'de de var)."),
                    ("Otoyol, köprü ve tünel geçiş borcu (e-Devlet)", "https://www.turkiye.gov.tr/karayollari-otoyol-kopru-ve-tunel-gecis-ihlalli-gecis-ve-borc-sorgulama-plakaya-bagli-gercek-kisi", "Plakaya bağlı geçiş ve ihlal sorgulama.")])]),
      steps=["İstanbul'daysan günlük trafik indeksine bak; indeks 0–100 arasıdır ve yükseldikçe trafik yoğunlaşır.", "Anlık durum için şehrinin ya da Karayolları'nın resmî canlı haritasını aç.", "Yolculuktan önce otoyol ve köprü geçiş borcunu e-Devlet'ten kontrol et."],
      how="İstanbul trafik indeksi, İBB Açık Veri Portalı'ndaki “İstanbul Trafik İndeksi” veri setinden her gün otomatik bir görevle çekilir ve doğrulanır. İndeks günlük ortalamadır, canlı değildir. Kaynak bir haftadan uzun süre yeni veri yayımlamazsa sayfa veriyi güncel saymaz ve tarihini açıkça gösterir.",
      lim="Anlık trafik verisini ücretsiz ve izinli olarak sunan ulusal bir açık servis olmadığından canlı yoğunluk haritası göstermiyoruz; resmî haritalara yönlendiriyoruz. Bağlantılar kurumların kendi sitelerine gider.",
      faq=[("Neden kendi canlı trafik haritanız yok?", "Canlı trafik verisi veren ücretsiz ve izinli bir açık servis bulamadık; harita servisleri ücretli anahtar istiyor. Sahte ya da tahmini yoğunluk göstermek yerine resmî kaynaklara bağlantı veriyoruz."),
           ("Trafik indeksi ne anlama geliyor?", "İBB'nin hesapladığı 0–100 arası bir yoğunluk ölçüsüdür. Burada günlük ortalama, en düşük ve en yüksek değerler gösterilir.")]))

# --- 4) Toplu taşıma
def izbus():
    return ('<section id="izbus" class="box iz"><h2>İzmir: durağa yaklaşan otobüsler (canlı)</h2>'
            '<form id="iz-form" class="iz-form" role="search"><label for="iz-q">Durak adı ya da numarası</label><input id="iz-q" autocomplete="off" placeholder="ör. Konak ya da 10086"><button class="btn">Göster</button></form>'
            '<ul id="iz-res" class="iz-res"></ul><h3 id="iz-title" class="iz-title"></h3><div id="iz-out" aria-live="polite"></div><p id="iz-stamp" class="lv-stamp"></p><p id="iz-stops-meta" class="note"></p></section>')
add("toplu-tasima", None, "life", "🚌", CUSTOM,
 dict(title="Toplu Taşıma: İzmir Canlı Otobüs ve Şehirlerin Resmî Sefer Bilgileri | Kolayı Var", h1="Toplu Taşıma Merkezi",
      desc="İzmir'de durağa yaklaşan ESHOT otobüslerini canlı gör; İstanbul, Ankara, İzmir, Bursa ve diğer şehirlerin metro, otobüs, vapur ve tren seferleri için resmî kaynaklar tek yerde.",
      lede="İzmir'de durağına yaklaşan otobüsleri belediyenin açık verisinden canlı izle; diğer şehirler için resmî sefer sayfalarına git.", main=izbus()
           + links([("İstanbul", [("Metro İstanbul", "https://www.metro.istanbul/", "Metro, tramvay ve füniküler seferleri, duyurular."), ("İETT", "https://iett.istanbul/", "Otobüs hatları, sefer saatleri ve duraklar."), ("Şehir Hatları", "https://www.sehirhatlari.istanbul/", "Vapur sefer saatleri.")]),
                    ("Ankara", [("EGO Genel Müdürlüğü", "https://www.ego.gov.tr/", "Otobüs, metro ve Ankaray seferleri.")]),
                    ("İzmir", [("ESHOT", "https://www.eshot.gov.tr/", "Otobüs hat ve sefer saatleri."), ("İzmir Metro", "https://www.izmirmetro.com.tr/", "Metro ve tramvay seferleri."), ("İZBAN", "https://www.izban.com.tr/", "Banliyö tren seferleri.")]),
                    ("Diğer şehirler ve şehirlerarası", [("Burulaş (Bursa)", "https://www.burulas.com.tr/", "Bursaray, otobüs ve deniz otobüsü."), ("TCDD Taşımacılık", "https://www.tcddtasimacilik.gov.tr/", "YHT, anahat ve bölgesel tren seferleri.")])]),
      steps=["İzmir'deysen durak adını yaz, listeden durağını seç; yaklaşan otobüsler ve kaç durak uzakta oldukları gelir.", "Liste her 30 saniyede kendiliğinden yenilenir; son seçtiğin durak hatırlanır.", "Diğer şehirlerde resmî kurumun sefer sayfasını aç."],
      how="Canlı otobüs bilgisi İzmir Büyükşehir Belediyesi'nin açık veri portalındaki anonim “durağa yaklaşan otobüsler” servisinden doğrudan alınır. Durak listesi aynı portaldan haftada bir otomatik görevle çekilir. Servise ulaşılamazsa eski sonuç gösterilmez; sayfa bunu belirtir ve artan aralıklarla yeniden dener.",
      lim="Canlı veri şimdilik yalnızca, belediyesi bu veriyi açık ve anonim olarak sunan İzmir'de var. İstanbul ve Ankara'nın canlı servisleri erişim anahtarı ya da izin gerektirdiği için resmî sayfalarına yönlendiriyoruz. Gece ve seferin olmadığı saatlerde liste boştur.",
      faq=[("Neden yalnızca İzmir canlı?", "İzmir Büyükşehir Belediyesi canlı otobüs verisini anonim ve açık olarak yayımlıyor. Diğer büyükşehirlerin canlı servisleri anahtar ya da başvuru gerektiriyor; izinsiz veri çekmiyoruz."),
           ("Durak numaramı nereden bulurum?", "Durak tabelasında yazar; ya da durak adının bir kısmını yazıp listeden seçebilirsin.")]))

# --- 5) Spor
add("spor-merkezi", None, "life", "⚽", ENGINE,
 dict(title="Spor Merkezi: Süper Lig, Basketbol ve Voleybol İçin Resmî Fikstür Kaynakları | Kolayı Var", h1="Spor Merkezi",
      desc="Futbol, basketbol ve voleybolda fikstür, puan durumu ve maç sonuçları için federasyonların ve liglerin resmî sayfaları; takip ettiğin maçları geri sayımla aile takvimine ekleme.",
      lede="Fikstür, puan durumu ve sonuçlar için federasyonların resmî sayfalarına tek yerden ulaş. Canlı skor göstermiyoruz; nedenini aşağıda açıklıyoruz.",
      main='<div class="hub-alert"><b>Canlı skor neden yok?</b> Süper Lig ve Basketbol Süper Ligi\'nin canlı skorlarını ücretsiz ve izinli sunan bir servis bulunmuyor; mevcut servislerin hepsi ücretli ya da hesap ve gizli anahtar gerektiriyor. Canlıymış gibi görünen tahmini ya da kopyalanmış skor göstermek yerine resmî kaynaklara bağlantı veriyoruz.</div>'
           + links([("Futbol", [("Türkiye Futbol Federasyonu", "https://www.tff.org/", "Süper Lig ve alt ligler: fikstür, puan durumu, sonuçlar."), ("UEFA", "https://www.uefa.com/", "Şampiyonlar Ligi, Avrupa Ligi ve Konferans Ligi.")]),
                    ("Basketbol", [("Türkiye Basketbol Federasyonu", "https://www.tbf.org.tr/", "Basketbol Süper Ligi ve kadın ligleri."), ("EuroLeague", "https://www.euroleaguebasketball.net/", "EuroLeague ve EuroCup.")]),
                    ("Voleybol", [("Türkiye Voleybol Federasyonu", "https://www.tvf.org.tr/", "Sultanlar Ligi ve Efeler Ligi.")])])
           + '<p class="note">Takip ettiğin bir maçın tarihini <a href="/aile-takvimi/">Aile Takvimi</a>ne ya da <a href="/geri-sayim/">Geri Sayım</a> aracına ekleyerek hatırlatma alabilirsin.</p>',
      steps=["Takip ettiğin ligin federasyon sayfasını aç.", "Önemli bir maçın tarihini Aile Takvimi'ne ya da Geri Sayım'a ekle.", "Takvim dosyası (.ics) indirerek telefonunun takvimine aktar."],
      how="Bu sayfa yalnızca resmî kaynaklara yönlendirir; skor verisi işlemez.",
      lim="Canlı skor, fikstür ve puan durumu verisini ücretsiz ve izinli sağlayan bir kaynak bulunduğunda bu sayfa otomatik veriyle güncellenecek. O zamana kadar resmî siteler esastır.",
      faq=[("Canlı skor eklenecek mi?", "Ücretsiz, anahtarsız ve kullanım izni açık bir veri kaynağı bulunursa eklenecek. Ücretli ya da izinsiz kaynak kullanmıyoruz.")]))

# --- 7) Kesinti merkezi
EDAS = [("Boğaziçi Elektrik (BEDAŞ)", "https://www.bedas.com.tr/", "İstanbul Avrupa Yakası"), ("AYEDAŞ", "https://www.ayedas.com.tr/", "İstanbul Anadolu Yakası"), ("Trakya EDAŞ", "https://www.trakyaedas.com.tr/", "Edirne, Kırklareli, Tekirdağ"),
        ("Uludağ EDAŞ", "https://www.uedas.com.tr/", "Bursa, Balıkesir, Çanakkale, Yalova"), ("Sakarya EDAŞ (SEDAŞ)", "https://www.sedas.com/", "Sakarya, Kocaeli, Düzce, Bolu"), ("Osmangazi EDAŞ", "https://www.oedas.com.tr/", "Eskişehir, Afyonkarahisar, Bilecik, Kütahya, Uşak"),
        ("Gediz Elektrik", "https://www.gdzelektrik.com.tr/", "İzmir, Manisa"), ("ADM Elektrik", "https://www.admelektrik.com.tr/", "Aydın, Denizli, Muğla"), ("Başkent EDAŞ", "https://www.baskentedas.com.tr/", "Ankara, Zonguldak, Kastamonu, Karabük, Bartın, Kırıkkale, Çankırı"),
        ("Akdeniz EDAŞ", "https://www.akdenizedas.com.tr/", "Antalya, Isparta, Burdur"), ("Toroslar EDAŞ", "https://www.toroslaredas.com.tr/", "Adana, Mersin, Hatay, Osmaniye, Gaziantep, Kilis"), ("Meram EDAŞ", "https://www.meramedas.com.tr/", "Konya, Aksaray, Karaman, Kırşehir, Nevşehir, Niğde"),
        ("Kayseri ve Civarı Elektrik", "https://www.kcetas.com.tr/", "Kayseri"), ("Çamlıbel EDAŞ", "https://www.camlibeledas.com.tr/", "Sivas, Tokat, Yozgat"), ("Yeşilırmak EDAŞ", "https://www.yesilirmakedas.com.tr/", "Samsun, Amasya, Çorum, Ordu, Sinop"),
        ("Çoruh EDAŞ", "https://www.coruhedas.com.tr/", "Trabzon, Rize, Artvin, Giresun, Gümüşhane"), ("Aras EDAŞ", "https://www.arasedas.com.tr/", "Erzurum, Kars, Ağrı, Ardahan, Bayburt, Erzincan, Iğdır"), ("Fırat EDAŞ", "https://www.firatedas.com.tr/", "Elazığ, Malatya, Bingöl, Tunceli"),
        ("Dicle EDAŞ", "https://www.dicleedas.com.tr/", "Diyarbakır, Şanlıurfa, Mardin, Batman, Siirt, Şırnak"), ("Vangölü EDAŞ", "https://www.vedas.com.tr/", "Van, Bitlis, Muş, Hakkari"), ("AKEDAŞ", "https://www.akedas.com.tr/", "Kahramanmaraş, Adıyaman")]
add("kesinti-merkezi", None, "life", "⚡", ENGINE,
 dict(title="Elektrik, Su ve Doğalgaz Kesintisi: İl İl Resmî Kesinti Sayfaları | Kolayı Var", h1="Elektrik, Su ve Doğalgaz Kesinti Merkezi",
      desc="İlindeki elektrik dağıtım şirketini ve büyükşehir su ve doğalgaz kuruluşlarını bul; planlı kesinti ve arıza duyurularına resmî sayfalarından ulaş. Arıza hatları: 185 su, 186 elektrik, 187 doğalgaz.",
      lede="İlini bul, ilgili dağıtım şirketinin planlı kesinti sayfasına git. Acil arıza için ücretsiz hatlar: 185 su, 186 elektrik, 187 doğalgaz.",
      main='<div class="hub-search"><label for="ks-q">İlini yaz</label><input id="ks-q" placeholder="ör. Kocaeli" autocomplete="off" oninput="(function(v){v=v.toLocaleLowerCase(\'tr\');document.querySelectorAll(\'.hub-list li\').forEach(function(li){li.hidden=v&&li.textContent.toLocaleLowerCase(\'tr\').indexOf(v)<0;})})(this.value)"></div>'
           '<div class="hub-alert ok"><b>Acil arıza hatları (ücretsiz):</b> 185 Su · 186 Elektrik · 187 Doğalgaz</div>'
           + links([("Elektrik dağıtım şirketleri (21 bölge)", [(n, u, "Hizmet bölgesi: " + r) for n, u, r in EDAS]),
                    ("Su ve kanalizasyon (büyükşehirler)", [("İSKİ", "https://www.iski.istanbul/", "İstanbul"), ("ASKİ", "https://www.aski.gov.tr/", "Ankara"), ("İZSU", "https://www.izsu.gov.tr/", "İzmir"), ("BUSKİ", "https://www.buski.gov.tr/", "Bursa"),
                      ("ASAT", "https://www.asat.gov.tr/", "Antalya"), ("KOSKİ", "https://www.koski.gov.tr/", "Konya"), ("İSU", "https://www.isu.gov.tr/", "Kocaeli"), ("MESKİ", "https://www.meski.gov.tr/", "Mersin"), ("GASKİ", "https://www.gaski.gov.tr/", "Gaziantep"), ("KASKİ", "https://www.kaski.gov.tr/", "Kayseri")]),
                    ("Doğalgaz dağıtım", [("İGDAŞ", "https://www.igdas.istanbul/", "İstanbul"), ("Başkentgaz", "https://www.baskentgaz.com.tr/", "Ankara"), ("İzmirgaz", "https://www.izmirgaz.com.tr/", "İzmir"), ("Bursagaz", "https://www.bursagaz.com.tr/", "Bursa"),
                      ("Enerya", "https://www.enerya.com.tr/", "Konya, Antalya, Denizli ve diğer hizmet bölgeleri"), ("Aksa Doğalgaz", "https://www.aksadogalgaz.com.tr/", "Çok sayıda ilde dağıtım bölgeleri")])], note="Bölge eşleşmeleri dağıtım şirketlerinin lisans bölgelerine göredir. İlini kutucuğa yazarak listeyi daraltabilirsin."),
      steps=["İlini arama kutusuna yaz; ilgili elektrik, su ve doğalgaz kuruluşu kalır.", "Kuruluşun sitesinde “Planlı kesintiler” bölümünden ilçe ve mahalleni seç.", "Acil bir arızada ücretsiz hatları ara: 185, 186 ya da 187."],
      how="Elektrikte Türkiye 21 dağıtım bölgesine ayrılır ve her bölgenin kesinti duyurularını o bölgenin dağıtım şirketi yayımlar. Su büyükşehirlerde belediyenin su idaresine, doğalgaz ise ilindeki dağıtım şirketine aittir. Bağlantılar kurumların kendi sitelerine gider.",
      lim="Kesinti duyurularını her kuruluş kendi sitesinde farklı biçimde yayımlıyor ve ortak bir açık veri servisi yok; bu yüzden duyuruları kopyalamıyor, resmî sayfalara yönlendiriyoruz. Su ve doğalgazda listede olmayan iller için belediyenin ya da EPDK'nın sayfasına bakabilirsin.",
      faq=[("Elektriğim kesildi, nereyi aramalıyım?", "Dağıtım şirketinin ücretsiz 186 arıza hattını ara. Planlı bir kesinti olup olmadığını şirketin sitesindeki kesinti sayfasından da kontrol edebilirsin."),
           ("Neden kesintileri doğrudan burada göstermiyorsunuz?", "21 elektrik şirketi ve onlarca su ve gaz kuruluşu duyurularını farklı biçimlerde ve çoğunlukla izinsiz çekilemeyecek şekilde yayımlıyor. Eksik ya da eski kesinti bilgisi göstermek yanıltıcı olacağı için resmî sayfalara yönlendiriyoruz.")]))

# --- 8) Kargo
add("kargo-takip", None, "life", "📦", ENGINE,
 dict(title="Kargo Takip Merkezi: Tüm Kargo Firmaları ve Takip Numaralarım | Kolayı Var", h1="Kargo Takip Merkezi",
      desc="Yurtiçi, Aras, DHL eCommerce (MNG), PTT, Sürat, HepsiJET, UPS, DHL ve FedEx gönderilerini tek listede tut; takip numarasını kopyala ve firmanın resmî takip sayfasını tek dokunuşla aç.",
      lede="Bekleyen gönderilerini tek listede tut, firmanın resmî takip sayfasını tek dokunuşla aç. Numaraların yalnızca bu cihazda saklanır.", main=engine("kargo"),
      steps=["Kargo firmasını seç ve takip numarasını yaz; neyin geldiğini not edebilirsin.", "“Takip sayfası”na bas; firmanın resmî sayfası açılır (destekleyen firmalarda numara otomatik dolar).", "Teslim aldığında kutuyu işaretle; teslim edilenler listenin sonuna iner."],
      how="Durum bilgisi firmanın kendi takip sayfasında gösterilir. Kargo firmalarının ücretsiz ve izinli bir takip servisi olmadığı için durumu otomatik sorgulamıyoruz; otomatik takip yapıyormuş gibi davranmıyoruz.",
      lim="Takip numaraları yalnızca bu tarayıcıda tutulur ve hiçbir yere gönderilmez; takip sayfasını açtığında numara yalnızca ilgili kargo firmasına iletilir. Bazı firmalar numarayı adresle almadığı için sayfada yeniden yapıştırman gerekebilir (Kopyala düğmesi bunun için).",
      faq=[("Kargomun durumunu neden burada göremiyorum?", "Kargo firmaları ücretsiz bir takip servisi sunmuyor; izinsiz sorgu yapmamak için durumu firmanın kendi sayfasında gösteriyoruz."),
           ("Takip numaram güvende mi?", "Numara yalnızca bu cihazda saklanır. Takip sayfasını açtığında yalnızca o firmaya gider.")]))

# ============================================================ B. PARA, ALIŞVERİŞ VE FIRSATLAR
def simple(slug_tr, slug_en, cat, icon, id_, tr, en):
    tr["main"] = engine(id_) + tr.get("after", "");
    if en:
        en["main"] = engine(id_) + en.get("after", "")
    add(slug_tr, slug_en, cat, icon, ENGINE, tr, en)

simple("akilli-alisveris-listesi", "en/shopping-list", "fin", "🛒", "alisveris",
 dict(title="Akıllı Alışveriş Listesi: Kategorili Liste ve Bütçe Takibi | Kolayı Var", h1="Akıllı Alışveriş Listesi",
      desc="Ürünleri reyonlara göre gruplayan, alınanları işaretleyen, tahmini toplamı bütçeyle karşılaştıran alışveriş listesi. Listeyi metin olarak paylaş; veriler cihazında kalır.",
      lede="Ürünleri ekle, reyonlara göre sıralansın; markette alınanları işaretle, toplamın bütçeni aşıp aşmadığını gör.",
      steps=["Ürün adını yaz; istersen miktar, kategori ve tahmini fiyat ekle.", "Markette aldıkça kutuyu işaretle; alınanlar listenin sonuna iner.", "Bütçeni yaz, toplamı gör; listeyi WhatsApp'a yapıştırmak için metin olarak kopyala."],
      how="Ürünler kategori sırasına göre (manav, kahvaltılık, et, temel gıda…) dizilir, böylece markette reyon reyon ilerleyebilirsin. Tahmini toplam yalnızca fiyat girdiğin ürünlerden hesaplanır. Ev Stok aracındaki azalan ürünler tek tuşla bu listeye eklenebilir.",
      lim="Liste yalnızca bu cihazda saklanır; başka biriyle paylaşmak için metin olarak kopyalayıp gönderebilirsin. Fiyatlar senin tahminindir.",
      faq=[("Listeyi eşimle nasıl paylaşırım?", "“Listeyi metin olarak kopyala” düğmesiyle kategorili listeyi kopyalayıp mesajla gönderebilirsin. Ortak, canlı bir liste için sunucu gerektiğinden verilerini dışarı göndermiyoruz."),
           ("Market fiyatlarını nereden bakabilirim?", 'Resmî fiyat karşılaştırması için TÜBİTAK\'ın Market Fiyatı platformuna bakabilirsin; bağlantısı Market Fırsatları sayfasında.')],
      after='<p class="note">Sık aldıklarını unutmamak için <a href="/ev-stok-skt-takibi/">Ev Stok ve SKT Takibi</a>, sepetleri karşılaştırmak için <a href="/sepet-karsilastirma/">Market Sepeti Karşılaştırma</a>.</p>'),
 dict(title="Smart Shopping List With Categories and a Budget", h1="Smart Shopping List",
      desc="A shopping list that groups items by aisle, lets you tick off what you bought and compares the estimated total with your budget. Copy it as text; data stays on your device.",
      lede="Add items and they sort by aisle; tick them off in the shop and see whether the total fits your budget.",
      steps=["Type an item; optionally add a quantity, category and estimated price.", "Tick items as you buy them; ticked items move to the bottom.", "Set a budget and see the total; copy the list as text to share it."],
      how="Items are sorted by category so you can work through the shop aisle by aisle. The estimated total only counts items with a price. Low-stock items from the Pantry Tracker can be added in one tap.",
      lim="The list stays on this device; to share it, copy it as text. Prices are your estimates.",
      faq=[("How do I share the list?", "Use “Copy list as text” and paste it into a message. A live shared list would need a server, so we do not send your data anywhere."), ("Can I reuse a list?", "Untick items instead of deleting them, or use “Clear ticked items” after shopping.")]))

simple("fiyat-takip-defteri", "en/price-tracker", "fin", "📈", "fiyat",
 dict(title="Ürün Fiyat Takip Defteri: Gördüğün Fiyatları Kaydet, Geçmişi Gör | Kolayı Var", h1="Ürün Fiyat Takip Defteri",
      desc="Takip ettiğin ürünlerin fiyatını mağaza, tarih ve bağlantıyla kaydet; en düşük ve en yüksek fiyatı, değişimi ve küçük grafiği yalnızca kendi kayıtlarından gör.",
      lede="Beklediğin ürünün fiyatını her gördüğünde kaydet; geçmiş ve en düşük fiyat yalnızca senin kayıtlarından oluşur.",
      steps=["Ürünü, mağazayı ve gördüğün fiyatı tarihiyle ekle.", "Aynı ürünü farklı günlerde ve mağazalarda kaydettikçe değişimi gör.", "En düşük fiyatı yakaladığında karar vermek için özet kartlarına bak."],
      how="Aynı adla girilen kayıtlar aynı ürün sayılır. Her ürün için son, en düşük ve en yüksek fiyat ile kayıt sayısı; iki ve daha fazla kayıt varsa küçük bir çizgi grafiği gösterilir. Her satırda bir önceki kayda göre artış ya da azalış yazar.",
      lim="Hiçbir fiyat otomatik çekilmez ve tahmin edilmez; grafikte yalnızca senin girdiğin fiyatlar vardır. Veriler bu cihazda saklanır.",
      faq=[("Fiyatları otomatik takip ediyor mu?", "Hayır. Mağazaların ücretsiz ve izinli bir fiyat servisi olmadığından otomatik çekmiyoruz; gerçek olmayan bir grafik göstermemek için yalnızca senin kayıtlarını kullanıyoruz.")]),
 dict(title="Price Tracker Notebook: Log Prices and See the History", h1="Price Tracker Notebook",
      desc="Log the prices you see with the shop, date and link; see the lowest and highest price, the change and a small chart built only from your own entries.",
      lede="Log the price each time you see it; the history and lowest price come only from your own entries.",
      steps=["Add the product, shop and price with the date.", "Log the same product on different days or shops to see the change.", "Check the summary cards to spot the lowest price."],
      how="Entries with the same name count as one product. Each product shows the latest, lowest and highest price and a small line chart once there are two entries.",
      lim="Nothing is fetched or estimated automatically; the chart only contains your own prices. Data stays on this device.",
      faq=[("Does it track prices automatically?", "No. Shops offer no free, permitted price feed, so to avoid showing an unreal chart only your entries are used.")]))

simple("aylik-butce-plani", "en/envelope-budget", "fin", "✉️", "butce",
 dict(title="Aylık Bütçe Planı: Zarf Yöntemiyle Kategori Kategori Harcama Limiti | Kolayı Var", h1="Aylık Bütçe Planı (Zarf Yöntemi)",
      desc="Her harcama kategorisi için aylık bir limit (zarf) belirle, harcadıkça kaydet; hangi zarfta ne kaldığını, günlük harcayabileceğin tutarı ve aşımları anında gör.",
      lede="Market, faturalar, ulaşım… Her kategoriye aylık bir zarf ayır, harcadıkça kaydet; zarfında ne kaldığını ve günde ne harcayabileceğini gör.",
      steps=["Bu ay için her kategoriye “Aylık limit (zarf)” kaydı ekle.", "Harcadıkça “Harcama” kaydı gir; tarih bu aya göre gruplanır.", "Çubuklar zarfının ne kadarını kullandığını gösterir; kırmızı aşımdır."],
      how="Zarf yöntemi her kategoriye önceden sabit bir tutar ayırmaya dayanır. Bu ayın limitleri ve harcamaları toplanır; kalan tutar ayın kalan gün sayısına bölünerek günlük harcanabilir tutar bulunur. Bir zarf %85'i aşınca sarı, limiti aşınca kırmızı olur.",
      lim="Veriler bu cihazda saklanır. Gelir ve gider kaydı ile aylık özet için Gelir Gider Takibi aracını da kullanabilirsin; bu araç planlamaya odaklanır.",
      faq=[("Gelir Gider Takibi'nden farkı ne?", "Gelir Gider Takibi ne kazandığını ve harcadığını kaydeder. Zarf bütçesi ise harcamadan önce her kategoriye sınır koymanı sağlar."), ("Ay değişince ne olur?", "Özet her zaman içinde bulunduğun ayı gösterir; yeni ay için limitleri yeniden eklersin. Eski kayıtlar silinmez.")],
      after='<p class="note">Gelir ve giderlerinin tamamı için <a href="/gelir-gider-takibi/">Gelir Gider Takibi</a>, sabit ödemeler için <a href="/odeme-takvimi/">Ödeme Takvimi</a>.</p>'),
 dict(title="Envelope Budget: Monthly Spending Limits by Category", h1="Envelope Budget",
      desc="Set a monthly limit (envelope) for each spending category and log spending as you go; see what is left in each envelope, what you can spend per day and any overspend.",
      lede="Give each category a monthly envelope, log your spending, and see what is left and what you can spend per day.",
      steps=["Add a “Monthly limit (envelope)” for each category this month.", "Log spending as you go.", "Bars show how much of each envelope is used; red means over."],
      how="This month's limits and spending are totalled; what is left is divided by the days remaining to show a daily allowance. An envelope turns amber above 85% and red when over.",
      lim="Data stays on this device. For a full income and spending record use the Budget Tracker; this tool is for planning.",
      faq=[("How is it different from the Budget Tracker?", "The Budget Tracker records what you earn and spend. Envelopes set limits before you spend.")]))

simple("odeme-takvimi", "en/payment-calendar", "fin", "📅", "odeme",
 dict(title="Ödeme Takvimi: Kira, Fatura, Taksit ve Maaş Günü Hatırlatıcı | Kolayı Var", h1="Maaş ve Ödeme Takvimi",
      desc="Kira, fatura, kredi taksiti, kart ve maaş günlerini takvimde gör; tekrarlayan ödemeler otomatik ilerler. Bu ayın toplamı, yaklaşanlar ve telefon takvimine aktarma (.ics).",
      lede="Tekrarlayan ödemelerini ve maaş gününü bir kez gir; takvimde gör, ödediklerini işaretle, telefonuna hatırlatma olarak aktar.",
      steps=["Ödemenin adını, tutarını, sıradaki tarihini ve tekrarını (her ay, her hafta…) gir.", "Ödediğinde kutuyu işaretle; tekrarlayan ödeme bir sonraki döneme kendiliğinden geçer.", "“Takvime ekle” ile tüm ödemeleri hatırlatmalı olarak telefon takvimine aktar."],
      how="Tekrarlayan ödemelerde sıradaki tarih her ay aynı güne kurulur; ay o günü içermiyorsa (ör. 31) ayın son günü kullanılır. Bu ayın takvimi gelir (yeşil) ve ödeme (kırmızı) günlerini gösterir; özet bu aydaki tekrarları toplar. Takvim dosyası, standart iCalendar biçiminde ve ödemeden 12 saat önce uyarı içerecek şekilde oluşturulur.",
      lim="Veriler yalnızca bu cihazda saklanır; sayfa kapalıyken bildirim gönderemeyiz. Kesin hatırlatma için takvim dosyasını telefonuna aktar.",
      faq=[("Telefonuma hatırlatma nasıl gelir?", "“Takvime ekle (.ics)” dosyasını aç; telefonunun takvimi ödemeleri tekrarlarıyla ve 12 saat önceden uyarıyla ekler."), ("Ödendi işaretleyince ne oluyor?", "Tekrarlayan ödemelerde tarih bir sonraki döneme ilerler ve son ödeme tarihi not edilir.")]),
 dict(title="Payment Calendar: Rent, Bills, Instalments and Payday Reminders", h1="Payment and Payday Calendar",
      desc="See rent, bills, loan instalments, cards and paydays on a calendar; repeating payments move forward automatically. This month's total, what is coming up and export to your phone calendar (.ics).",
      lede="Enter repeating payments and payday once; see them on a calendar, tick them off and export reminders to your phone.",
      steps=["Enter the name, amount, next date and how often it repeats.", "Tick it when paid; repeating payments move to the next period.", "Use “Add to calendar” to export everything with reminders."],
      how="Monthly payments keep the same day; if a month is shorter, the last day is used. The calendar shows income in green and payments in red. The .ics file includes a reminder 12 hours before.",
      lim="Data stays on this device and we cannot notify you while the page is closed; export to your phone calendar for reliable reminders.",
      faq=[("How do I get reminders on my phone?", "Open the .ics file; your phone calendar adds the payments with their repeats and a 12-hour reminder.")]))

simple("abonelik-takibi", "en/subscription-tracker", "fin", "🔁", "abonelik",
 dict(title="Abonelik Takibi: Dijital Platform, İnternet ve Üyelik Maliyetleri | Kolayı Var", h1="Abonelik ve Üyelik Takipçisi",
      desc="Dizi, müzik, internet, bulut ve spor salonu aboneliklerinin aylık ve yıllık toplam maliyetini, yenileme tarihlerini ve 30 gündür kullanmadığın abonelikleri gör.",
      lede="Bütün aboneliklerini tek listede gör: ayda ve yılda ne ödüyorsun, ne zaman yenileniyor, hangisini artık kullanmıyorsun?",
      steps=["Hizmeti, ücreti, dönemini ve sonraki yenileme tarihini ekle.", "Kullandığın gün “Bugün kullandım”a bas; 30 gündür kullanılmayanlar sarıyla işaretlenir.", "Yenileme tarihlerini takvim dosyası olarak telefonuna aktar."],
      how="Yıllık abonelikler 12'ye, haftalıklar 52/12 ile çarpılarak aylığa çevrilir. “Kullanılmayan” sayımı, son kullanım tarihin 30 günden eskiyse yapılır ve iptal edersen ayda ne kadar kalacağı gösterilir.",
      lim="Abonelik bilgileri bu cihazda saklanır; hiçbir hesabına bağlanmayız ve iptal işlemi yapmayız. İptal yolunu not alanına yazabilirsin.",
      faq=[("Aboneliklerimi otomatik buluyor mu?", "Hayır; banka ya da e-posta hesabına bağlanmıyoruz. Bilgileri kendin girersin ve yalnızca bu cihazda kalır.")]),
 dict(title="Subscription Tracker: Streaming, Internet and Membership Costs", h1="Subscription Tracker",
      desc="See the monthly and yearly cost of all your subscriptions, their renewal dates and the ones you have not used for 30 days.",
      lede="All your subscriptions in one list: what you pay per month and year, when they renew and which you no longer use.",
      steps=["Add the service, price, billing period and next renewal.", "Press “Used today” when you use it; ones unused for 30 days are flagged.", "Export renewal dates to your phone calendar."],
      how="Yearly prices are divided by 12 and weekly ones multiplied by 52/12. A subscription counts as unused if the last use is over 30 days ago, and you see what cancelling would save.",
      lim="Data stays on this device; we never connect to your accounts or cancel anything.",
      faq=[("Does it find my subscriptions automatically?", "No. We do not connect to bank or email accounts; you enter them yourself.")]))

add("market-firsatlari", None, "fin", "🏷️", ENGINE,
 dict(title="Market Fırsatları: Resmî Fiyat Karşılaştırma ve Haftalık Kataloglar | Kolayı Var", h1="Market Fırsatları ve Katalog Merkezi",
      desc="TÜBİTAK'ın resmî Market Fiyatı karşılaştırma platformu ile BİM, A101, ŞOK, Migros ve CarrefourSA'nın haftalık kampanya ve katalog sayfaları tek yerde; kendi sepetini karşılaştırma aracı.",
      lede="Resmî market fiyatı karşılaştırmasına ve zincir marketlerin güncel kampanya sayfalarına tek yerden git.",
      main='<div class="hub-alert"><b>Kampanyaları neden doğrudan burada göstermiyoruz?</b> Marketlerin kampanya ve katalog verisi için ücretsiz ve izinli bir servis yok. Resmî Market Fiyatı platformu da veri kullanım izni yayımlamıyor. Bu yüzden içerik kopyalamıyor, resmî sayfalara yönlendiriyoruz.</div>'
           + links([("Resmî fiyat karşılaştırma", [("Market Fiyatı (TÜBİTAK)", "https://marketfiyati.org.tr/", "Sanayi ve Teknoloji Bakanlığı, Ticaret Bakanlığı ve TCMB iş birliğiyle; zincir marketlerdeki ürün fiyatları.")]),
                    ("Zincir marketlerin kampanya sayfaları", [("BİM", "https://www.bim.com.tr/", "Aktüel ürünler ve haftalık kampanyalar."), ("A101", "https://www.a101.com.tr/", "Aldın Aldın ve aktüel kataloglar."), ("ŞOK", "https://www.sokmarket.com.tr/", "Haftanın fırsatları."),
                      ("Migros", "https://www.migros.com.tr/", "Kampanyalar ve Money indirimleri."), ("CarrefourSA", "https://www.carrefoursa.com/", "Kampanyalar ve kataloglar.")])])
           + '<p class="note">Kendi sepetini marketler arasında kıyaslamak için <a href="/sepet-karsilastirma/">Market Sepeti Karşılaştırma</a>, paket boyları için <a href="/birim-fiyat-karsilastirma/">Birim Fiyat Karşılaştırma</a>, listeni hazırlamak için <a href="/akilli-alisveris-listesi/">Akıllı Alışveriş Listesi</a>.</p>',
      steps=["Belirli bir ürünün marketlerdeki fiyatını resmî Market Fiyatı platformunda ara.", "Haftalık aktüel ürünler için marketin kampanya sayfasını aç.", "Kendi sepetini Sepet Karşılaştırma aracında marketler arasında kıyasla."],
      how="Bu sayfa doğrulanmış resmî adreslere yönlendirir; fiyat ya da kampanya verisi işlemez.",
      lim="Kampanyalar marketlerin kendi sitelerinde yayımlanır ve sık değişir. Ücretsiz ve izinli bir veri kaynağı bulunursa sayfa otomatik kampanya listesiyle güncellenecek.",
      faq=[("Market Fiyatı platformu resmî mi?", "Evet. TÜBİTAK tarafından Sanayi ve Teknoloji Bakanlığı, Ticaret Bakanlığı ve Merkez Bankası iş birliğiyle geliştirildi.")]))

# ============================================================ C. ÖĞRENCİ VE GENÇLER
def study_main(l):
    t = {"tr": dict(goal="Günlük hedef (dakika)", sub="Ders", add="Ders ekle", newsub="Yeni ders adı", start="Çalışmaya başla", man="Elle ekle (dakika)", save="Ekle", week="Son 7 gün", today="Bugün"),
         "en": dict(goal="Daily goal (minutes)", sub="Subject", add="Add subject", newsub="New subject", start="Start studying", man="Add manually (minutes)", save="Add", week="Last 7 days", today="Today")}[l]
    return (f'<div id="study" class="st"><div class="st-grid"><section class="box st-timer"><div class="fields"><div class="field"><label for="st-sub">{t["sub"]}</label><select id="st-sub"></select></div>'
            f'<div class="field"><label for="st-goal">{t["goal"]}</label><input id="st-goal" type="number" min="10" max="900" step="10"></div></div>'
            f'<p id="st-clock" class="st-clock" aria-live="off">00:00:00</p><button type="button" id="st-start" class="btn st-btn">{t["start"]}</button>'
            f'<form id="st-manual" class="lf-inline"><label for="st-min">{t["man"]}</label><input id="st-min" type="number" min="1" max="600"><button class="btn ghost">{t["save"]}</button></form>'
            f'<form id="st-addsub" class="lf-inline"><label for="st-newsub">{t["add"]}</label><input id="st-newsub" placeholder="{t["newsub"]}"><button class="btn ghost">+</button></form></section>'
            f'<section class="box"><h2>{t["today"]}</h2><div id="st-today"></div></section></div>'
            f'<section class="box"><h2>{t["week"]}</h2><div id="st-week" class="st-week"></div></section></div>')
add("ders-calisma-merkezi", "en/study-hub", "edu", "📚", CUSTOM,
 dict(title="Ders Çalışma Merkezi: Süre Takibi, Günlük Hedef ve Seri | Kolayı Var", h1="Günlük Ders Çalışma Merkezi",
      desc="Ders ders çalışma süreni kronometreyle ölç, günlük hedefini belirle, haftalık grafiğini ve serini gör. Soru takipçisi, sınav planlayıcı ve ders programıyla bağlantılı.",
      lede="Hangi derse ne kadar çalıştığını ölç; günlük hedefe ulaştıkça serin uzasın. Diğer çalışma araçlarınla aynı yerde.", main=study_main("tr")
           + '<p class="note">Bağlantılı araçlar: <a href="/soru-takip/">Günlük Soru Takipçisi</a> · <a href="/sinav-calisma-planlayici/">Sınav Çalışma Planlayıcısı</a> · <a href="/ders-programi/">Haftalık Ders Programı</a> · <a href="/pomodoro-odak-saati/">Pomodoro</a> · <a href="/sinav-takvimi/">Sınav Takvimi 2027</a></p>',
      steps=["Derslerini ekle ve günlük hedef süreni belirle.", "Çalışmaya başlarken kronometreyi çalıştır, bitirince kaydet; unuttuysan süreyi elle ekle.", "Bugünkü ilerlemeni, ders dağılımını ve son 7 günü gör."],
      how="Kronometre başlangıç zamanını kaydeder; sekmeyi kapatıp açsan bile süre kaybolmaz. Seri, günlük hedefin en az yarısına ulaştığın ardışık günlerden oluşur. Soru takipçisine bugün kayıt girdiysen çözdüğün soru sayısı da gösterilir.",
      lim="Tüm kayıtlar bu cihazda saklanır. Seri ve hedef sistemi seni zorlamak için değil, ilerlemeni görmen içindir; bildirim ya da baskı oluşturmaz.",
      faq=[("Pomodoro'dan farkı ne?", "Pomodoro odak ve mola aralıklarını yönetir. Çalışma merkezi ise hangi derse günde ne kadar çalıştığını kaydeder ve haftalık tablonu gösterir; ikisini birlikte kullanabilirsin."), ("Sekmeyi kapatırsam süre kaybolur mu?", "Hayır, başlangıç zamanı kayıtlıdır; geri döndüğünde kronometre kaldığı yerden sayar.")]),
 dict(title="Study Hub: Time Tracking, Daily Goal and Streak", h1="Study Hub",
      desc="Time your study by subject, set a daily goal and see your weekly chart and streak. Linked with the practice question tracker, study planner and timetable.",
      lede="Track how long you study each subject; your streak grows as you reach your daily goal.", main=study_main("en")
           + '<p class="note">Related: <a href="/en/practice-question-tracker/">Practice Question Tracker</a> · <a href="/en/study-planner/">Exam Study Planner</a> · <a href="/en/class-timetable/">Class Timetable</a> · <a href="/en/flashcards/">Flashcards</a></p>',
      steps=["Add your subjects and set a daily goal.", "Start the timer when you study and stop to save; or add minutes manually.", "See today's progress, the subject split and the last 7 days."],
      how="The timer stores the start time, so closing the tab does not lose it. The streak counts consecutive days with at least half your goal.",
      lim="Everything stays on this device. The streak is there to show progress, not to pressure you; there are no notifications.",
      faq=[("What happens if I close the tab?", "The start time is saved; when you come back the timer carries on.")]))

def holi():
    return ('<div id="holidays"><div id="hd-next"></div><section class="box"><h2>2027 resmî tatil günleri</h2><table class="pr-tab hd-tab"><thead><tr><th>Tarih</th><th>Gün</th><th>Tatil</th></tr></thead><tbody id="hd-list"></tbody></table>'
            '<button type="button" id="hd-ics" class="btn ghost">Takvime ekle (.ics)</button></section><section class="box"><h2>Köprü günleri: az izinle uzun tatil</h2><ul id="hd-bridge" class="hd-bridge"></ul></section></div>')
add("resmi-tatiller", None, "edu", "🏖️", CUSTOM,
 dict(title="2027 Resmî Tatiller, Bayramlar ve Köprü Günleri | Kolayı Var", h1="2027 Resmî Tatiller ve Köprü Günleri",
      desc="2027'nin tüm resmî tatilleri ve dini bayramları (Ramazan Bayramı 9–11 Mart, Kurban Bayramı 16–19 Mayıs), hangi güne denk geldikleri, sıradaki tatile kalan gün ve yıllık izinle uzun tatil fırsatları.",
      lede="2027'de hangi gün tatil, hangisi hafta sonuna denk geliyor, kaç gün izinle kaç gün tatil yapılır? Hepsi tek sayfada.", main=holi(),
      steps=["Sıradaki tatili ve kalan günü en üstte gör.", "Listeden tüm tatillerin hangi güne denk geldiğine bak; geçmiş olanlar soluklaşır.", "Köprü günleri bölümünde 1–2 gün yıllık izinle oluşan uzun tatilleri gör, takvim dosyasını indir."],
      how="Ulusal bayram ve genel tatiller 2429 sayılı Ulusal Bayram ve Genel Tatiller Hakkında Kanun'a, dini bayram tarihleri Diyanet İşleri Başkanlığı'nın 2027 dini günler takvimine dayanır: Ramazan Bayramı 9–11 Mart (arefe 8 Mart), Kurban Bayramı 16–19 Mayıs (arefe 15 Mayıs). Arefe günleri saat 13.00'ten sonra tatildir. Köprü hesabı, hafta sonu ve tam gün tatiller arasında kalan 1–2 iş gününü bulur.",
      lim="Kamu için idari izin kararları ayrıca açıklanır ve bu listede yer almaz. Özel sektörde çalışma düzeni iş sözleşmesine göre değişebilir.",
      faq=[("2027 Ramazan Bayramı ne zaman?", "Diyanet takvimine göre 9–11 Mart 2027 (Salı–Perşembe); arefe 8 Mart Pazartesi öğleden sonra."), ("2027 Kurban Bayramı ne zaman?", "16–19 Mayıs 2027 (Pazar–Çarşamba); arefe 15 Mayıs Cumartesi. 19 Mayıs bayramın son gününe denk geliyor."),
           ("İdari izin var mı?", "İdari izin kararları Cumhurbaşkanlığı genelgesiyle ayrıca açıklanır; açıklandığında bu sayfa güncellenir.")]))

add("ilac-saatleri", "en/medication-schedule", "life", "💊", ENGINE,
 dict(title="İlaç ve Vitamin Saatleri Çizelgesi: Günlük Plan ve Yazdırılabilir Liste | Kolayı Var", h1="İlaç ve Vitamin Saatleri",
      desc="Doktorunun yazdığı ilaçları ve vitaminleri saatleriyle gir; bugünün çizelgesini saat saat gör, yazdır ve bitiş tarihlerini takip et. Doz önermez; veriler cihazında kalır.",
      lede="Kullandığın ilaçları ve vitaminleri doktorunun söylediği saatlerle gir; bugün ne zaman ne alacağını saat saat gör ve yazdır.", main=engine("ilac"),
      steps=["İlacı reçetedeki dozla ve saatleriyle (ör. 08:00, 20:00) ekle.", "Bugünün çizelgesinde geçen saatler soluklaşır; sıradakini görürsün.", "Çizelgeyi yazdırıp buzdolabına asabilir, bitiş tarihlerini yaklaşanlarda görebilirsin."],
      how="Bugün geçerli olan ilaçlar (başlangıç–bitiş arası) saatlerine göre tek bir zaman çizelgesinde birleştirilir. Bitiş tarihi olan ilaçlar yaklaşanlar listesine ve Benim Günüm sayfasına düşer.",
      lim="Bu araç tıbbi tavsiye vermez, doz önermez ve ilaç etkileşimlerini kontrol etmez; yalnızca senin girdiğin planı düzenler. Doz ve kullanım için doktoruna ya da eczacına danış. Bilgiler yalnızca bu cihazda saklanır.",
      faq=[("Doz önerisi veriyor mu?", "Hayır. Yalnızca doktorunun ya da eczacının söylediği planı kaydetmen içindir."), ("Hatırlatma alabilir miyim?", "Sayfa kapalıyken bildirim gönderemiyoruz. Çizelgeyi yazdırabilir ya da saatler için telefonunun alarmını kullanabilirsin.")]),
 dict(title="Medication and Supplement Schedule: Daily Plan and Printable List", h1="Medication Schedule",
      desc="Enter the medicines and supplements your doctor prescribed with their times; see today's schedule hour by hour, print it and keep track of end dates. Never suggests doses.",
      lede="Enter your medicines with the times your doctor gave you; see what to take when today and print it.", main=engine("ilac"),
      steps=["Add each medicine with the prescribed dose and times (e.g. 08:00, 20:00).", "Past times fade in today's schedule.", "Print it, and see end dates in the coming-up list."],
      how="Medicines valid today are merged into one timeline by time. End dates appear in the coming-up list and on My Day.",
      lim="This tool gives no medical advice, suggests no doses and does not check interactions; it only organises the plan you enter. Ask your doctor or pharmacist. Data stays on this device.",
      faq=[("Does it suggest doses?", "No. It only records the plan your doctor or pharmacist gave you.")]))

add("sayac-fatura-takibi", "en/meter-readings", "life", "🔌", ENGINE,
 dict(title="Sayaç ve Fatura Takibi: Elektrik, Doğalgaz ve Su Tüketimi | Kolayı Var", h1="Sayaç Okuma ve Fatura Takibi",
      desc="Elektrik, doğalgaz ve su sayaç değerlerini tarihleriyle kaydet; iki okuma arasındaki tüketimi, günlük ortalamayı ve faturadan birim maliyeti hesapla. Faturan gelmeden tüketimini gör.",
      lede="Sayacı okuduğunda değeri yaz; tüketimini, günlük ortalamanı ve birim maliyetini fatura gelmeden gör.", main=engine("sayac"),
      steps=["Sayaç türünü seç, okuma tarihini ve sayaçtaki değeri yaz.", "Fatura geldiğinde tutarı o tarihin okumasına ekle.", "İki okumadan sonra tüketim ve günlük ortalama; faturayla birlikte birim maliyet görünür."],
      how="Tüketim, ardışık iki okuma arasındaki farktır; gün sayısına bölünerek günlük ortalama bulunur. Birim maliyet, son faturanın tutarının o faturaya ait tüketime bölünmesiyle hesaplanır (vergiler ve sabit bedeller dahil ortalama maliyet).",
      lim="Hesaplar senin girdiğin değerlere dayanır; dağıtım şirketinin faturası esastır. Kayıtlar yalnızca bu cihazda saklanır.",
      faq=[("Doğalgazda m³ mü kWh mi girmeliyim?", "Sayacın gösterdiği değeri (m³) gir. Faturada kWh'ye çevrilir; birim maliyet burada m³ başına ortalama olarak gösterilir.")]),
 dict(title="Meter Readings and Bills: Electricity, Gas and Water Use", h1="Meter Readings and Bills",
      desc="Log electricity, gas and water meter readings with dates; see consumption between readings, the daily average and the unit cost from your bill before the bill arrives.",
      lede="Write down your meter reading; see your usage, daily average and unit cost before the bill comes.", main=engine("sayac"),
      steps=["Choose the meter, the date and the reading.", "When the bill arrives, add the amount to that reading.", "After two readings you see usage and the daily average; with a bill, the unit cost."],
      how="Usage is the difference between two readings, divided by the days for a daily average. Unit cost is the last bill divided by that bill's usage (an average including taxes and fixed charges).",
      lim="Results depend on your entries; the supplier's bill is what counts. Data stays on this device.",
      faq=[("Which unit should I enter for gas?", "Enter what your meter shows. The unit cost is shown per that unit.")]))

def exams_main():
    return ('<div id="exams"><div id="ex-summary"></div><div id="ex-chips" class="lf-chips" role="group" aria-label="Sınav grubu"></div><ul id="ex-list" class="ex-list"></ul>'
            '<button type="button" id="ex-ics" class="btn ghost">Takip ettiklerimi takvime ekle (.ics)</button></div>')
add("sinav-takvimi", None, "edu", "🗓️", CUSTOM,
 dict(title="2027 Sınav Takvimi: YKS, KPSS, ALES, DGS, YDS Başvuru ve Sonuç Tarihleri | Kolayı Var", h1="Sınav ve Başvuru Takvimi 2027",
      desc="ÖSYM 2027 takvimine göre YKS, KPSS, MSÜ, ALES, DGS, YDS, YÖKDİL, MEB-AGS, TUS ve diğer sınavların sınav, başvuru ve sonuç tarihleri; geri sayım, açık başvurular ve takvime ekleme.",
      lede="2027'de hangi sınav ne zaman, başvurular ne zaman açılıyor ve kapanıyor? Takip ettiğin sınavları işaretle, geri sayımı gör, telefon takvimine aktar.", main=exams_main(),
      steps=["Grubunu seç (üniversiteye giriş, lisans ve kamu, dil, öğretmenlik…).", "İlgilendiğin sınavları ☆ ile takip et; “Takip ettiklerim”de yalnız onlar görünür.", "Sınav, başvuru son günü ve sonuç tarihlerini tek dosyayla telefon takvimine ekle."],
      how="Tarihler ÖSYM'nin 28 Ekim 2026'da yayımladığı 2027 Yılı Sınav Takvimi'nden alınmıştır: örneğin YKS 19–20 Haziran (başvuru 4 Şubat–2 Mart, sonuç 21 Temmuz), KPSS A Grubu Genel Yetenek–Genel Kültür 12 Eylül, DGS 18 Temmuz. Durum (başvuru açık, başlamak üzere, kapandı, sonuç bekleniyor) her gün tarihe göre kendiliğinden hesaplanır.",
      lim="ÖSYM takvimi değişiklik yapabilir; başvuru ve sınav için ÖSYM'nin resmî duyurusunu esas al. KPSS Ön Lisans, Ortaöğretim ve EKPSS 2027 takviminde yer almadığı için listede yok. Geç başvuru günleri ve elektronik sınavlar (e-YDS gibi) ÖSYM sitesindedir.",
      extra='<p>Resmî kaynak: <a href="https://www.osym.gov.tr/" target="_blank" rel="noopener">ÖSYM</a>. Sınava hazırlık için <a href="/sinav-calisma-planlayici/">Sınav Çalışma Planlayıcısı</a> ve <a href="/geri-sayim/">Geri Sayım</a>.</p>',
      faq=[("2027 YKS ne zaman?", "TYT 19 Haziran, AYT ve YDT 20 Haziran 2027. Başvurular 4 Şubat–2 Mart 2027, sonuçlar 21 Temmuz 2027."), ("2027 KPSS ne zaman?", "KPSS A Grubu Genel Yetenek–Genel Kültür 12 Eylül, Alan Bilgisi 18–19 Eylül 2027. Başvurular 8–19 Temmuz, sonuçlar 13 Ekim 2027."),
           ("Tarihler değişirse?", "ÖSYM takvimi güncellerse bu sayfa da güncellenir; yine de başvuru öncesi ÖSYM duyurusunu kontrol et.")]))

add("burs-staj-firsatlari", None, "edu", "🎓", ENGINE,
 dict(title="Burs, Staj ve Öğrenci Fırsatları: Resmî Programlar Tek Yerde | Kolayı Var", h1="Burs, Staj ve Öğrenci Fırsatları",
      desc="KYK burs ve kredisi, TÜBİTAK burs programları, Yetenek Kapısı ve Millî Staj Programı, Erasmus+, ücretsiz BTK Akademi kursları gibi resmî öğrenci fırsatlarına doğrulanmış bağlantılar.",
      lede="Burs, staj ve ücretsiz eğitim için resmî programların doğrulanmış adresleri. Son başvuru tarihleri her yıl değiştiği için kurumun kendi duyurusunu esas al.",
      main=links([("Burs ve kredi", [("Kredi ve Yurtlar Genel Müdürlüğü (KYK)", "https://kygm.gsb.gov.tr/", "Yükseköğrenim burs ve kredisi, yurt başvuruları."), ("TÜBİTAK BİDEB", "https://bideb.tubitak.gov.tr/", "Lisans, lisansüstü ve araştırma bursları.")]),
                  ("Staj ve kariyer", [("Yetenek Kapısı", "https://www.yetenekkapisi.org/", "Cumhurbaşkanlığı İnsan Kaynakları Ofisi: Millî Staj Programı ve kariyer fırsatları."), ("Kariyer Kapısı – Kamu İşe Alım", "https://www.turkiye.gov.tr/cumhurbaskanligi-kamu-ise-alim", "Kamu kurumlarının iş ve staj ilanları (e-Devlet).")]),
                  ("Yurt dışı ve değişim", [("Türkiye Ulusal Ajansı (Erasmus+)", "https://www.ua.gov.tr/", "Erasmus+ öğrenci ve gençlik hareketlilikleri.")]),
                  ("Ücretsiz eğitim", [("BTK Akademi", "https://www.btkakademi.gov.tr/", "Yazılım, siber güvenlik ve dijital beceriler için ücretsiz sertifikalı kurslar."), 
                    ("Öğrenci Belgesi Sorgulama (e-Devlet)", "https://www.turkiye.gov.tr/yok-ogrenci-belgesi-sorgulama", "Başvurular için barkodlu öğrenci belgesi.")])], note="Bağlantılar kurumların kendi sitelerine gider. Son başvuru tarihlerini kurumun güncel duyurusundan kontrol et; eski tarih göstermemek için burada tarih yazmıyoruz.")
           + '<p class="note">Başvuru tarihlerini <a href="/geri-sayim/">Geri Sayım</a>a ya da <a href="/aile-takvimi/">Aile Takvimi</a>ne ekleyerek hatırlatma alabilirsin. Sınav tarihleri için <a href="/sinav-takvimi/">Sınav Takvimi 2027</a>.</p>',
      steps=["İlgilendiğin programın resmî sayfasını aç.", "Güncel duyurudaki son başvuru tarihini Geri Sayım ya da takvim aracına ekle.", "Gerekli belgeleri (öğrenci belgesi gibi) e-Devlet'ten hazırla."],
      how="Bu sayfa yalnızca resmî kurumların doğrulanmış adreslerine yönlendirir; başvuru almaz ve tarih uydurmaz.",
      lim="Programların koşulları ve tarihleri her yıl değişir. Kurumların ortak bir duyuru servisi olmadığı için duyuruları kopyalamıyor, resmî sayfalara yönlendiriyoruz.",
      faq=[("Burada başvuru yapabilir miyim?", "Hayır. Başvurular yalnızca kurumların kendi sitelerinden ve e-Devlet'ten yapılır."), ("Neden son başvuru tarihleri yazmıyor?", "Tarihler her yıl değişiyor ve otomatik doğrulanabilir bir kaynakları yok. Eski tarih göstermemek için kurumun güncel duyurusunu esas almanı öneriyoruz.")]))

# ============================================================ D. İŞ, KARİYER VE KAMU
add("is-ilanlari", None, "life", "💼", ENGINE,
 dict(title="İş İlanları Merkezi: İŞKUR, Kamu İşe Alım ve Resmî İlan Kaynakları | Kolayı Var", h1="Günlük İş İlanları Merkezi",
      desc="İŞKUR iş ilanları, Cumhurbaşkanlığı Kariyer Kapısı kamu işe alım ilanları ve diğer resmî kaynaklar tek yerde; başvurularını takip etmek için Kariyer Merkezi.",
      lede="Güncel ilanlar için resmî kaynaklara tek yerden git; yaptığın başvuruları Kariyer Merkezi'nde takip et.",
      main=links([("Resmî iş ilanı kaynakları", [("İŞKUR", "https://www.iskur.gov.tr/", "Türkiye İş Kurumu: şehir ve mesleğe göre iş ilanları, iş arayan kaydı."), ("Kariyer Kapısı – Kamu İşe Alım", "https://www.turkiye.gov.tr/cumhurbaskanligi-kamu-ise-alim", "Kamu kurumlarının personel alım ilanları (e-Devlet)."),
                    ("İlan.gov.tr", "https://www.ilan.gov.tr/", "Basın İlan Kurumu: resmî ilanlar, kamu personel alımları."), ("Tarım ve Orman Bakanlığı Kariyer Kapısı", "https://www.turkiye.gov.tr/tarim-ve-orman-kariyer-kapisi-kamu-ise-alim", "Bakanlık ve bağlı kurumların alımları (e-Devlet)."),
                    ("Siber Güvenlik Başkanlığı Kariyer Kapısı", "https://www.turkiye.gov.tr/siber-guvenlik-kariyer-kapisi-kamu-ise-alim", "Siber güvenlik alanında kamu alımları (e-Devlet).")]),
                  ("Hazırlık", [("SGK Tescil ve Hizmet Dökümü", "https://www.turkiye.gov.tr/sgk-tescil-ve-hizmet-dokumu", "Başvurularda istenen hizmet dökümü (e-Devlet)."), ("Adli Sicil Kaydı", "https://www.turkiye.gov.tr/adli-sicil-kaydi", "Adli sicil (sabıka) kaydı belgesi (e-Devlet).")])],
                 note="İlanlar kurumların kendi sitelerinde yayımlanır ve sürekli güncellenir; eski bir ilanı güncel gibi göstermemek için ilanları kopyalamıyoruz.")
           + '<p class="note">Başvurularını, mülakat tarihlerini ve sonuçlarını <a href="/kariyer-merkezi/">Kariyer Merkezi</a>nde takip et; CV\'ni <a href="/cv-hazirlama/">CV Hazırlama</a> aracıyla hazırla.</p>',
      steps=["İŞKUR'da şehrine ve mesleğine göre ilanları filtrele; kamu için Kariyer Kapısı'na bak.", "Başvurduğun ilanı Kariyer Merkezi'ne ekle.", "Gerekli belgeleri e-Devlet'ten hazırla."],
      how="Bu sayfa resmî ilan kaynaklarına yönlendirir; ilanlar ilgili kurumun sitesinde güncel olarak listelenir.",
      lim="İlan kaynaklarının ücretsiz ve izinli bir veri servisi olmadığından ilanları burada listelemiyoruz. Bağlantılar doğrulanmış resmî adreslerdir.",
      faq=[("İlanları neden burada listelemiyorsunuz?", "Resmî kaynakların izinli bir ilan servisi yok; kopyalanan ilanlar hızla eskir ve yanıltıcı olur. Güncel liste her zaman kurumun kendi sitesindedir.")]))

EDEVLET = [("Çalışma ve emeklilik", [("SGK Tescil ve Hizmet Dökümü", "sgk-tescil-ve-hizmet-dokumu"), ("4A Hizmet Dökümü (son 6 ay)", "4a-hizmet-dokumu"), ("Çalışma Hayatım", "calisma-hayatim"), ("Ne Zaman Emekli Olabilirim?", "sgk-ne-zaman-emekli-olabilirim")]),
           ("Araç ve trafik", [("Araç Plakasına Yazılan Ceza Sorgulama", "emniyet-arac-plakasina-yazilan-ceza-sorgulama"), ("Adıma Tescilli Araç Sorgulama", "turkiye-noterler-birligi-adima-tescilli-arac-sorgulama"), ("Araçlarım", "araclarim"), ("TÜVTÜRK Muayene Randevusu", "muayene-randevu-kayit"),
                               ("Otoyol, Köprü ve Tünel Geçiş Borcu (KGM)", "karayollari-otoyol-kopru-ve-tunel-gecis-ihlalli-gecis-ve-borc-sorgulama-plakaya-bagli-gercek-kisi")]),
           ("Vergi, tapu ve hukuk", [("Vergi Borcu Sorgulama ve Ödeme", "gib-vergi-borcu-sorgu"), ("Tapu Bilgileri Sorgulama", "tapu-bilgileri-sorgulama"), ("Dava Dosyası Sorgulama", "davalarim"), ("Adli Sicil Kaydı", "adli-sicil-kaydi")]),
           ("Belgeler ve diğer", [("Barkodlu Belge Doğrulama", "belge-dogrulama"), ("Öğrenci Belgesi Sorgulama", "yok-ogrenci-belgesi-sorgulama"), ("Askerliğim (MSB)", "mill-savunma-askerligim"), ("Kamu İşe Alım (Kariyer Kapısı)", "cumhurbaskanligi-kamu-ise-alim"),
                                  ("IMEI Sorgulama (BTK)", "imei-sorgulama"), ("Mobil Hat Sorgulama (BTK)", "mobil-hat-sorgulama"), ("CİMER Başvurusu", "cumhurbaskanligi-iletisim-merkezi")])]
add("e-devlet-kisayollari", None, "life", "🏛️", ENGINE,
 dict(title="e-Devlet Kısayolları: Hizmet Dökümü, Trafik Cezası, Vergi Borcu ve Daha Fazlası | Kolayı Var", h1="Kamu İşlemleri ve e-Devlet Kısayol Merkezi",
      desc="SGK hizmet dökümü, çalışma hayatım, emeklilik, araç ve trafik cezası, vergi borcu, tapu, dava dosyası, adli sicil ve diğer sık kullanılan e-Devlet hizmetlerine doğrulanmış resmî bağlantılar.",
      lede="En çok kullanılan e-Devlet hizmetlerine tek dokunuşla git. Bağlantılar doğrudan turkiye.gov.tr'ye açılır; e-Devlet şifreni asla burada istemeyiz.",
      main='<div class="hub-alert ok"><b>Güvenlik:</b> Kolayı Var hiçbir zaman e-Devlet şifreni, T.C. kimlik numaranı ya da doğrulama kodunu istemez. Giriş yalnızca adres çubuğunda <b>turkiye.gov.tr</b> yazan resmî sayfada yapılır.</div>'
           + links([(g, [(n, "https://www.turkiye.gov.tr/" + s, "turkiye.gov.tr/" + s) for n, s in items]) for g, items in EDEVLET], note="Adresler 23 Aralık 2026'da e-Devlet Kapısı'nın kendi sayfalarından tek tek doğrulandı.")
           + links([("Sağlık", [("e-Nabız", "https://enabiz.gov.tr/", "Tahlil sonuçları, reçeteler ve sağlık kayıtların (Sağlık Bakanlığı)."), ("MHRS", "https://www.mhrs.gov.tr/", "Hastane ve aile hekimi randevusu (ALO 182).")])]),
      steps=["İşlemin bulunduğu grubu bul ve bağlantıya dokun.", "Açılan sayfanın adres çubuğunda turkiye.gov.tr yazdığını kontrol et.", "Kimliğini yalnızca e-Devlet'in kendi giriş ekranında doğrula."],
      how="Bu sayfa yalnızca resmî hizmet adreslerine bağlantı içerir; hiçbir veri toplamaz ve hiçbir işlem yapmaz. Adresler e-Devlet Kapısı'nın sık kullanılan hizmetler listesinden ve tek tek açılarak doğrulanmıştır.",
      lim="Hizmet adresleri e-Devlet tarafından değiştirilebilir; bozuk bir bağlantı görürsen bize bildirmen yeterli. Bazı hizmetler yalnızca e-Devlet şifresi, e-imza ya da mobil imza ile kullanılabilir.",
      faq=[("Şifremi buraya girmem gerekiyor mu?", "Hayır, kesinlikle. Kolayı Var hiçbir zaman şifre ya da kimlik bilgisi istemez. Giriş yalnızca turkiye.gov.tr adresindeki resmî ekranda yapılır."), ("Bağlantılar güvenli mi?", "Evet; hepsi doğrudan turkiye.gov.tr, enabiz.gov.tr ve mhrs.gov.tr gibi resmî alan adlarına gider.")]))

simple("kariyer-merkezi", "en/career-hub", "life", "🧭", "kariyer",
 dict(title="Kariyer Merkezi: İş Başvurusu Takibi ve Mülakat Hazırlığı | Kolayı Var", h1="Kişisel Kariyer Merkezi",
      desc="İş başvurularını durumuna göre (başvurdum, mülakat, teklif…) takip et, sıradaki adımların tarihini gör; mülakat hazırlık listesi ve CV aracıyla bağlantılı kariyer merkezi.",
      lede="Başvurularını tek yerde takip et: hangi şirkete ne zaman başvurdun, mülakat ne zaman, teklif geldi mi? CV'n ve mülakat hazırlığın da burada.",
      steps=["Başvurduğun şirketi, pozisyonu ve durumu ekle.", "Mülakat gibi sıradaki adımın tarihini yaz; yaklaşanlarda ve Benim Günüm'de görünür.", "Mülakattan önce aşağıdaki hazırlık listesine göz at; CV'ni CV Hazırlama aracında güncelle."],
      how="Başvurular durumlarına göre bir akışta sayılır. Sıradaki adım tarihleri takvim dosyası olarak telefonuna aktarılabilir.",
      lim="Bilgiler yalnızca bu cihazda saklanır; hiçbir iş sitesine bağlanmaz.",
      faq=[("CV aracıyla bağlantısı nedir?", "CV'ni CV Hazırlama aracında hazırlarsın; o da bu cihazda saklanır. Kariyer merkezi başvuru ve hazırlık sürecini takip eder.")],
      after='<section class="box kv-prep"><h2>Mülakat hazırlık listesi</h2><ul class="kv-check"><li>Şirketin ne yaptığını, ürünlerini ve son haberlerini oku.</li><li>İlan metnindeki her gereksinim için kendi deneyiminden bir örnek hazırla.</li><li>“Kendinden bahset” sorusu için 1–2 dakikalık, işe odaklı bir özet çalış.</li><li>Zorlandığın bir işi ve nasıl çözdüğünü durum–görev–eylem–sonuç sırasıyla anlatmaya hazırlan.</li><li>Maaş beklentin için piyasayı araştır ve bir aralık belirle.</li><li>Görüşmecilere soracağın 2–3 soru yaz.</li><li>Çevrim içi görüşmede kamera, mikrofon ve bağlantını önceden test et.</li></ul>'
            '<p class="note">Hazırlık: <a href="/cv-hazirlama/">CV Hazırlama</a> · <a href="/kamera-mikrofon-testi/">Kamera ve Mikrofon Testi</a> · <a href="/is-ilanlari/">İş İlanları Merkezi</a> · <a href="/brutten-nete-maas-hesaplama/">Brütten Nete Maaş</a></p></section>'),
 dict(title="Career Hub: Job Application Tracker and Interview Prep", h1="Career Hub",
      desc="Track job applications by status (applied, interview, offer…), see the dates of your next steps, and prepare for interviews with a checklist; linked with the resume builder.",
      lede="Track every application in one place: where you applied, when the interview is and whether an offer came in.",
      steps=["Add the company, role and status.", "Add the date of the next step; it shows in Coming up and on My Day.", "Check the interview checklist below and update your resume."],
      how="Applications are counted by status in a pipeline. Next-step dates can be exported to your phone calendar.",
      lim="Data stays on this device and never connects to job sites.",
      faq=[("How does it relate to the resume builder?", "Write your resume in the Resume Builder; the career hub tracks applications and preparation.")],
      after='<section class="box kv-prep"><h2>Interview checklist</h2><ul class="kv-check"><li>Read what the company does, its products and recent news.</li><li>Prepare an example from your experience for each requirement in the ad.</li><li>Practise a 1–2 minute, job-focused answer to “Tell me about yourself”.</li><li>Prepare a story about a hard problem using situation, task, action and result.</li><li>Research pay and decide on a range.</li><li>Write 2–3 questions to ask.</li><li>Test your camera, microphone and connection before a video interview.</li></ul>'
            '<p class="note">Prep: <a href="/en/resume-builder/">Resume Builder</a> · <a href="/en/camera-mic-test/">Camera and Mic Test</a></p></section>'))

simple("mesai-vardiya-takvimi", "en/shift-tracker", "fin", "⏱️", "mesai",
 dict(title="Mesai ve Vardiya Takvimi: Çalışma Saatleri, Fazla Mesai ve İzin Takibi | Kolayı Var", h1="İş ve Mesai Takip Merkezi",
      desc="Çalıştığın günleri, giriş–çıkış saatlerini, fazla mesaiyi, gece vardiyalarını, yıllık izni ve raporu takvimde tut; aylık toplam saatleri ve fazla çalışmayı otomatik gör.",
      lede="Her iş gününü saatleriyle kaydet; ay sonunda kaç saat çalıştığını, ne kadar fazla mesai yaptığını ve kaç gün izin kullandığını gör.",
      steps=["Tarihi, türü (normal, fazla mesai, gece, izin…) ve giriş–çıkış saatlerini gir; molayı dakika olarak ekle.", "Saat girmek istemezsen toplam saati elle yaz.", "Bu ayın takvimi ve toplamları otomatik hesaplanır; ücret için fazla mesai hesaplama aracına geç."],
      how="Süre, çıkış eksi giriş saatinden mola düşülerek bulunur; gece yarısını geçen vardiyalar doğru hesaplanır. İzin, rapor ve hafta tatili günleri çalışma saatine eklenmez.",
      lim="Kayıtlar yalnızca bu cihazda saklanır ve kendi takibin içindir; resmî puantaj işverenin kayıtlarıdır. Ücret hesabı için Fazla Mesai Hesaplama aracını kullan.",
      faq=[("Gece vardiyası nasıl hesaplanıyor?", "Çıkış saati girişten küçükse vardiyanın ertesi güne geçtiği kabul edilir (ör. 22:00–06:00 = 8 saat, moladan önce)."), ("Ücretimi hesaplıyor mu?", "Bu araç saatleri takip eder. Fazla mesai ücretini Fazla Mesai Hesaplama aracıyla bulabilirsin.")]),
 dict(title="Shift Tracker: Hours Worked, Overtime and Leave", h1="Shift and Hours Tracker",
      desc="Log the days you work, start and end times, overtime, night shifts, annual leave and sick days on a calendar; see monthly hours and overtime automatically.",
      lede="Log each work day with its hours; at the end of the month see your total hours, overtime and leave.",
      steps=["Enter the date, type and start/end times; add your break in minutes.", "Or type the total hours.", "This month's calendar and totals update automatically."],
      how="Hours are end minus start minus break; shifts past midnight are handled. Leave, sick and rest days are not counted as worked hours.",
      lim="Data stays on this device and is for your own records; official timesheets belong to your employer.",
      faq=[("How are night shifts handled?", "If the end time is earlier than the start, the shift is taken to end the next day.")]))

# ============================================================ E. AİLE, EV VE KİŞİSEL
simple("aile-takvimi", "en/family-calendar", "life", "👨‍👩‍👧", "aile",
 dict(title="Aile Takvimi: Doğum Günleri, Randevular ve Önemli Günler | Kolayı Var", h1="Aile Takvimi ve Hatırlatma Merkezi",
      desc="Aile bireylerinin doğum günlerini, yıl dönümlerini, okul ve doktor randevularını ve ortak görevleri tek takvimde tut; kaç yaşına gireceğini gör, telefon takvimine aktar.",
      lede="Doğum günleri, randevular, okul toplantıları… Ailenin önemli günlerini bir kez gir; yaklaşanları gör, telefonuna hatırlatma olarak aktar.",
      steps=["Başlığı, kimi ilgilendirdiğini, türünü ve tarihini ekle; doğum günleri otomatik her yıl tekrarlar.", "Doğum yılını girersen kaç yaşına gireceği yazar.", "Takvim dosyasını indirip ailenin telefonlarına ekleyerek paylaş."],
      how="Tekrarlayan günlerde sıradaki tarih otomatik hesaplanır. Önümüzdeki 7 gün içindekiler vurgulanır; 60 gün içindekiler yaklaşanlar listesinde, 14 gün içindekiler Benim Günüm'de görünür.",
      lim="Takvim yalnızca bu cihazda saklanır; paylaşım isteğe bağlıdır ve takvim dosyasını kendin göndererek yapılır. Hiçbir aile bilgisi sunucuya gönderilmez.",
      faq=[("Ailemle nasıl paylaşırım?", "“Takvime ekle (.ics)” ile dosyayı indirip mesajla gönder; açan kişinin telefon takvimine hatırlatmalarıyla eklenir. Sunucu kullanmadığımız için verilerin bizde değil, sende kalır.")]),
 dict(title="Family Calendar: Birthdays, Appointments and Important Days", h1="Family Calendar",
      desc="Keep family birthdays, anniversaries, school and doctor appointments and shared tasks in one calendar; see the age someone turns and export to your phone calendar.",
      lede="Enter your family's important days once; see what is coming up and export reminders to your phone.",
      steps=["Add the title, who it is for, the type and date; birthdays repeat every year.", "Add the birth year to see the age they turn.", "Download the calendar file to share it."],
      how="Repeating dates are calculated automatically. The next 7 days are highlighted; 14 days show on My Day.",
      lim="The calendar stays on this device; sharing is optional and done by sending the calendar file yourself.",
      faq=[("How do I share it with my family?", "Download the .ics file and send it; it adds the events to their phone calendar.")]))

simple("ev-isleri-cizelgesi", "en/chore-rota", "life", "🧹", "evisleri",
 dict(title="Ev İşleri Paylaşım Çizelgesi: Sırası Kendiliğinden Dönen Görevler | Kolayı Var", h1="Ev İşleri Paylaşım Çizelgesi",
      desc="Bulaşık, çamaşır, çöp, temizlik gibi ev işlerini aile ya da ev arkadaşlarıyla adil paylaş; sıra her gün, hafta ya da ayda kendiliğinden döner, kimde ne olduğu tek bakışta görünür.",
      lede="Görevi ve sırayla yapacak kişileri yaz; sıra kendiliğinden dönsün, bu hafta kimde ne olduğunu herkes görsün.",
      steps=["Görevi ve sırayla yapacakları virgülle yaz (ör. Ayşe, Mert, Can).", "Ne sıklıkla döneceğini ve başlangıç gününü seç.", "Yapılınca kutuyu işaretle; yeni dönemde işaret kendiliğinden kalkar ve sıra sonraki kişiye geçer."],
      how="Sıra, başlangıç gününden bu yana geçen dönem sayısına göre hesaplanır; bu yüzden kimse unutmasa da sıra şaşmaz. Üstteki özet bu dönem her kişiye düşen görevleri gösterir.",
      lim="Çizelge bu cihazda saklanır. Evdeki herkesin görmesi için ekranı paylaşabilir ya da yazdırabilirsin.",
      faq=[("Biri bir haftayı atlarsa?", "Sıra takvime göre döner. Takası elle yapmak için kişilerin sırasını değiştirebilir ya da başlangıç gününü kaydırabilirsin.")]),
 dict(title="Chore Rota: Shared Household Tasks That Rotate Automatically", h1="Chore Rota",
      desc="Share chores fairly with family or housemates; the turn rotates daily, weekly or monthly on its own and everyone can see who does what.",
      lede="Enter a chore and the people taking turns; the rota rotates by itself.",
      steps=["Enter the chore and people, comma separated.", "Choose how often it rotates and the start date.", "Tick it when done; the tick clears in the next period."],
      how="The turn is based on the number of periods since the start date, so it never drifts. The summary shows each person's chores now.",
      lim="The rota stays on this device; share the screen or print it.",
      faq=[("What if someone skips a week?", "The rota follows the calendar. Reorder the names or move the start date to swap turns.")]))

simple("ev-stok-skt-takibi", "en/pantry-tracker", "life", "🥫", "stok",
 dict(title="Ev Stok ve Son Kullanma Tarihi Takibi: Mutfak ve Temizlik Ürünleri | Kolayı Var", h1="Ev Stok ve Son Kullanma Tarihi Takibi",
      desc="Mutfak, buzdolabı, temizlik ve ilaç dolabındaki ürünlerin miktarını ve son kullanma tarihlerini takip et; tarihi yaklaşanları öne çıkar, azalanları tek tuşla alışveriş listesine ekle.",
      lede="Evdekileri kaydet; süresi geçecek ürünleri zamanında gör, azalanları tek dokunuşla alışveriş listesine at.",
      steps=["Ürünü, yerini, miktarını ve varsa son kullanma tarihini ekle; “en az” sayısı belirle.", "Kullandıkça −1, aldıkça +1'e bas.", "Azalanları “Alışveriş listesine ekle” ile Akıllı Alışveriş Listesi'ne gönder."],
      how="Ürünler son kullanma tarihine göre sıralanır; süresi geçenler kırmızı, 7 gün içinde geçecekler sarı gösterilir ve Benim Günüm'e düşer. Miktar “en az” sınırının altına inince ürün azalanlar arasına girer.",
      lim="Veriler bu cihazda saklanır. Son kullanma tarihi geçmiş ürünler için ambalajdaki uyarıları ve kendi değerlendirmeni esas al.",
      faq=[("Alışveriş listesine nasıl gidiyor?", "Azalan ürünler, Akıllı Alışveriş Listesi'ne eksik miktarlarıyla eklenir; listede zaten varsa tekrar eklenmez.")]),
 dict(title="Pantry Tracker: Stock and Use-by Dates at Home", h1="Pantry and Use-by Tracker",
      desc="Track how much you have in the kitchen, fridge, cleaning and medicine cupboards and when it expires; spot items close to their date and add low items to your shopping list in one tap.",
      lede="Log what you have; see what is about to expire and send low items to your shopping list.",
      steps=["Add the item, place, quantity and use-by date; set a minimum.", "Tap −1 or +1 as you use or buy.", "Send low items to the Smart Shopping List."],
      how="Items are sorted by use-by date; expired ones are red and those within 7 days amber. Below the minimum an item counts as running low.",
      lim="Data stays on this device. Follow the packaging and your own judgement for expired items.",
      faq=[("How does it reach the shopping list?", "Low items are added with the missing quantity; items already on the list are not added twice.")]))

simple("arac-bakim-takibi", "en/car-maintenance", "life", "🚗", "arac",
 dict(title="Araç Bakım Takibi: Muayene, Sigorta, Yağ ve Lastik Hatırlatıcı | Kolayı Var", h1="Araç Sahibi Kontrol Merkezi",
      desc="Muayene, trafik sigortası, kasko, MTV, yağ ve lastik değişimi, bakım ve masraflarını kaydet; tarih ve kilometreye göre yaklaşan işlemleri gör. Resmî sorgulara bağlantılar; plaka sunucuya gitmez.",
      lede="Aracının bakım geçmişini ve masraflarını tut; muayene, sigorta ve bakım zamanı yaklaşınca tarih ya da kilometreye göre gör.",
      steps=["İşlemi, tarihini, kilometreyi ve tutarı kaydet.", "Sonraki tarih ya da sonraki kilometreyi yaz; yaklaşınca uyarı görünür.", "Resmî sorgular için aşağıdaki e-Devlet bağlantılarını kullan."],
      how="Tarihe bağlı işlemler 30 gün kala sarı, geçince kırmızı olur. Kilometreye bağlı işlemler, girdiğin en yüksek kilometreye 1.000 km kala listelenir. Motorlu Taşıtlar Vergisi her yıl Ocak ve Temmuz aylarında iki taksitte ödenir; bunları tekrarlayan kayıt olarak ekleyebilirsin.",
      lim="Plaka, şasi gibi bilgiler hiçbir sunucuya gönderilmez; not alanına yazarsan yalnızca bu cihazda kalır. Kayıtlar kendi takibin içindir.",
      faq=[("Muayene tarihimi nereden öğrenirim?", "Ruhsatında ya da e-Devlet'teki Araçlarım hizmetinde yazar. TÜVTÜRK randevusunu e-Devlet'ten alabilirsin.")],
      after=links([("Resmî araç sorguları (e-Devlet)", [("Araçlarım", "https://www.turkiye.gov.tr/araclarim", "Adına kayıtlı araçlar ve bilgileri."), ("TÜVTÜRK Muayene Randevusu", "https://www.turkiye.gov.tr/muayene-randevu-kayit", "Araç muayenesi randevusu al."),
                     ("Araç Plakasına Yazılan Ceza", "https://www.turkiye.gov.tr/emniyet-arac-plakasina-yazilan-ceza-sorgulama", "Trafik cezası sorgulama."), ("Vergi Borcu (MTV dahil)", "https://www.turkiye.gov.tr/gib-vergi-borcu-sorgu", "Gelir İdaresi vergi borcu sorgulama ve ödeme.")])])),
 dict(title="Car Maintenance Tracker: Service, Insurance, Oil and Tyre Reminders", h1="Car Maintenance Tracker",
      desc="Log inspections, insurance, tax, oil and tyre changes, services and costs; see what is due by date and mileage. Nothing about your car is sent to a server.",
      lede="Keep your car's service history and costs; see when inspection, insurance and services are due by date or mileage.",
      steps=["Log the job, date, mileage and cost.", "Add the next due date or mileage; a warning appears when it is close.", "Use the summary to see this year's costs."],
      how="Date-based items turn amber 30 days before and red when overdue. Mileage-based items show when within 1,000 km of your latest odometer reading.",
      lim="Registration details are never sent anywhere; anything you note stays on this device.",
      faq=[("Can it remind me on my phone?", "Export the coming-up dates as a calendar file and add them to your phone calendar.")]))

def easy(l):
    t = {"tr": dict(on="Kolay görünümü aç", off="Kolay görünümü kapat", read="Sayfayı sesli oku", stop="Okumayı durdur", size="Yazı boyutu"), "en": dict(on="Turn on easy view", off="Turn off easy view", read="Read the page aloud", stop="Stop reading", size="Text size")}[l]
    tiles = ({"tr": [("☀️", "Benim Günüm", "/benim-gunum/"), ("🕌", "Namaz vakitleri", "/namaz-vakitleri/"), ("💊", "İlaç saatleri", "/ilac-saatleri/"), ("🌦️", "Hava durumu", "/hava-durumu/"), ("🏛️", "e-Devlet kısayolları", "/e-devlet-kisayollari/"), ("👨‍👩‍👧", "Aile takvimi", "/aile-takvimi/")],
              "en": [("☀️", "My Day", "/en/my-day/"), ("💊", "Medication schedule", "/en/medication-schedule/"), ("🌦️", "Weather", "/en/weather/"), ("👨‍👩‍👧", "Family calendar", "/en/family-calendar/"), ("🛒", "Shopping list", "/en/shopping-list/"), ("🔌", "Meter readings", "/en/meter-readings/")]}[l])
    em = ('<div class="ez-emerg"><b>Acil numaralar</b><a href="tel:112">112 Acil Çağrı</a><a href="tel:182">182 MHRS randevu</a><a href="tel:186">186 Elektrik arıza</a><a href="tel:187">187 Doğalgaz acil</a></div>' if l == "tr" else '<div class="ez-emerg"><b>In Türkiye, the emergency number is</b><a href="tel:112">112</a></div>')
    return (f'<div class="ez"><div class="ez-ctl box"><button type="button" class="btn ez-toggle" data-on="{t["on"]}" data-off="{t["off"]}">{t["on"]}</button>'
            f'<button type="button" class="btn ghost ez-read" data-read="{t["read"]}" data-stop="{t["stop"]}">🔊 {t["read"]}</button></div>{em}'
            '<div class="ez-tiles">' + "".join(f'<a class="ez-tile" href="{u}"><span aria-hidden="true">{i}</span>{n}</a>' for i, n, u in tiles) + "</div></div>")
add("kolay-kullanim", "en/easy-view", "life", "🔍", [],
 dict(title="Kolay Kullanım Modu: Büyük Yazı, Yüksek Kontrast ve Sesli Okuma | Kolayı Var", h1="Kolay Kullanım Merkezi",
      desc="Tüm sitede büyük yazı, yüksek kontrast, büyük düğmeler ve sesli okuma sağlayan kolay görünüm; ileri yaştakiler için en çok kullanılan hizmetlere büyük kısayollar ve acil numaralar.",
      lede="Tek düğmeyle tüm sitede yazıları büyüt, kontrastı artır ve sayfaları sesli dinle. En sık kullanılan hizmetler büyük düğmelerle burada.", main=easy("tr"),
      steps=["“Kolay görünümü aç”a bas; tercih tüm sayfalarda geçerli olur ve bu cihazda hatırlanır.", "Her sayfanın sağ alt köşesindeki 🔍 düğmesiyle istediğin an açıp kapatabilirsin.", "“Sayfayı sesli oku” ile sayfanın ana metnini tarayıcının Türkçe sesiyle dinle."],
      how="Kolay görünüm yazı boyutunu yaklaşık %25 büyütür, satır aralığını açar, renkleri yüksek kontrastlı yapar, bağlantıların altını çizer, düğmeleri büyütür ve hareketli efektleri kapatır. Sesli okuma tarayıcının yerleşik konuşma özelliğini kullanır; ses hiçbir sunucuya gönderilmez.",
      lim="Sesli okuma tarayıcıda Türkçe ses yüklüyse çalışır; yoksa cihaz ayarlarından Türkçe ses eklenebilir. Bazı sayfalardaki grafikler kontrast modunda farklı görünebilir.",
      faq=[("Kolay görünümü nasıl kapatırım?", "Sağ alttaki 🔍 düğmesine ya da bu sayfadaki “Kolay görünümü kapat” düğmesine bas."), ("Sesli okuma neden çalışmıyor?", "Tarayıcında konuşma özelliği ya da Türkçe ses olmayabilir. Telefonun dil ve ses ayarlarından Türkçe metin okuma sesini ekleyebilirsin.")]),
 dict(title="Easy View: Large Text, High Contrast and Read Aloud", h1="Easy View",
      desc="An easy view for the whole site with large text, high contrast, bigger buttons and read-aloud, plus big shortcuts to the most used tools.",
      lede="One button makes text larger and clearer across the whole site and reads pages aloud.", main=easy("en"),
      steps=["Press “Turn on easy view”; it applies on every page and is remembered on this device.", "Use the 🔍 button at the bottom right of any page to switch it on or off.", "Use “Read the page aloud” to hear the main text."],
      how="Easy view enlarges text by about 25%, adds line spacing, uses high-contrast colours, underlines links, enlarges buttons and turns off motion. Read-aloud uses your browser's built-in speech; no audio is sent anywhere.",
      lim="Read-aloud needs a voice for the page language in your browser or device settings.",
      faq=[("How do I turn it off?", "Press the 🔍 button at the bottom right, or “Turn off easy view” here.")]))

# ---- SEO: arama sonucunda kesilmeyen başlık (≤65) ve açıklamalar (≤160) ----
FIX = {
 "kolay-kullanim": ("Kolay Kullanım: Büyük Yazı ve Sesli Okuma | Kolayı Var", "Tüm sitede büyük yazı, yüksek kontrast ve sesli okuma sağlayan kolay görünüm; ileri yaştakiler için büyük kısayollar ve acil numaralar."),
 "sayac-fatura-takibi": ("Sayaç ve Fatura Takibi: Elektrik, Gaz, Su | Kolayı Var", "Elektrik, doğalgaz ve su sayacını kaydet; iki okuma arasındaki tüketimi, günlük ortalamayı ve faturadan birim maliyeti fatura gelmeden gör."),
 "ilac-saatleri": ("İlaç ve Vitamin Saatleri Çizelgesi | Kolayı Var", "Doktorunun yazdığı ilaçları saatleriyle gir; bugünün çizelgesini saat saat gör, yazdır, bitiş tarihlerini takip et. Doz önermez, veriler cihazında kalır."),
 "akaryakit-fiyatlari": ("Akaryakıt Fiyatları ve Yakıt Defteri | Kolayı Var", "Benzin, motorin ve LPG için dağıtıcıların resmî fiyat sayfaları; ödediğin fiyatları kaydedip tüketimini (L/100 km) ve harcamanı hesaplayan defter."),
 "spor-merkezi": ("Spor Merkezi: Resmî Fikstür ve Puan Durumu | Kolayı Var", "Futbol, basketbol ve voleybolda fikstür, puan durumu ve sonuçlar için federasyonların resmî sayfaları; önemli maçları takvimine ekle."),
 "en/car-maintenance": ("Car Maintenance Tracker: Service and Insurance", None),
 "ders-calisma-merkezi": ("Ders Çalışma Merkezi: Süre, Hedef ve Seri | Kolayı Var", "Ders ders çalışma süreni ölç, günlük hedef belirle, haftalık grafiğini ve serini gör. Soru takipçisi ve sınav planlayıcıyla bağlantılı."),
 "sinav-takvimi": ("2027 Sınav Takvimi: YKS, KPSS, ALES, DGS | Kolayı Var", "ÖSYM 2027 takvimine göre YKS, KPSS, ALES, DGS, YDS, MSÜ ve diğer sınavların sınav, başvuru ve sonuç tarihleri; geri sayım ve takvime ekleme."),
 "kariyer-merkezi": ("Kariyer Merkezi: Başvuru Takibi ve Mülakat | Kolayı Var", "İş başvurularını durumuna göre takip et, sıradaki adımların tarihini gör; mülakat hazırlık listesi ve CV aracıyla bağlantılı kariyer merkezi."),
 "benim-gunum": ("Benim Günüm: Hava, Vakit, Ödemeler Tek Ekranda | Kolayı Var", "Hava ve giyim önerisi, sıradaki namaz vakti, yaklaşan ödeme ve doğum günleri, favori araçların ve günün notu tek ekranda. Veriler cihazında kalır."),
 "odeme-takvimi": ("Ödeme Takvimi: Kira, Fatura, Taksit, Maaş | Kolayı Var", "Kira, fatura, taksit, kart ve maaş günlerini takvimde gör; tekrarlayan ödemeler kendiliğinden ilerler. Telefon takvimine hatırlatmalı aktar (.ics)."),
 "toplu-tasima": ("Toplu Taşıma: İzmir Canlı Otobüs ve Seferler | Kolayı Var", "İzmir'de durağa yaklaşan ESHOT otobüslerini canlı gör; İstanbul, Ankara, İzmir ve Bursa'nın resmî metro, otobüs, vapur ve tren sefer sayfaları."),
 "abonelik-takibi": ("Abonelik Takibi: Aylık ve Yıllık Maliyet | Kolayı Var", "Dizi, müzik, internet ve üyeliklerin aylık ve yıllık toplamını, yenileme tarihlerini ve 30 gündür kullanmadığın abonelikleri tek listede gör."),
 "e-devlet-kisayollari": ("e-Devlet Kısayolları: En Çok Kullanılanlar | Kolayı Var", "SGK hizmet dökümü, emeklilik, trafik cezası, vergi borcu, tapu, dava dosyası ve adli sicil gibi e-Devlet hizmetlerine doğrulanmış resmî bağlantılar."),
 "kargo-takip": ("Kargo Takip Merkezi: Tüm Firmalar Tek Liste | Kolayı Var", "Yurtiçi, Aras, PTT, Sürat, HepsiJET, UPS, DHL ve diğer gönderilerini tek listede tut; takip numarasını kopyala, resmî takip sayfasını aç."),
 "burs-staj-firsatlari": ("Burs, Staj ve Öğrenci Fırsatları | Kolayı Var", "KYK burs ve kredisi, TÜBİTAK bursları, Yetenek Kapısı ve Millî Staj Programı, Erasmus+ ve ücretsiz BTK Akademi kurslarına resmî bağlantılar."),
 "market-firsatlari": ("Market Fırsatları ve Resmî Fiyat Karşılaştırma | Kolayı Var", "TÜBİTAK'ın resmî Market Fiyatı platformu ile BİM, A101, ŞOK, Migros ve CarrefourSA kampanya sayfaları tek yerde; kendi sepetini karşılaştır."),
 "is-ilanlari": ("İş İlanları: İŞKUR ve Kamu İşe Alım | Kolayı Var", "İŞKUR iş ilanları, Kariyer Kapısı kamu işe alım ilanları ve diğer resmî kaynaklar tek yerde; başvurularını Kariyer Merkezi'nde takip et."),
 "aylik-butce-plani": ("Aylık Bütçe Planı: Zarf Yöntemi | Kolayı Var", "Her harcama kategorisine aylık limit (zarf) koy, harcadıkça kaydet; zarflarda ne kaldığını ve günde ne kadar harcayabileceğini anında gör."),
 "akilli-alisveris-listesi": ("Akıllı Alışveriş Listesi ve Bütçe | Kolayı Var", "Ürünleri reyonlara göre gruplayan, alınanları işaretleyen ve toplamı bütçeyle karşılaştıran alışveriş listesi. Metin olarak paylaş; veriler cihazında."),
 "mesai-vardiya-takvimi": ("Mesai ve Vardiya Takvimi | Kolayı Var", "Çalışma günlerini, giriş–çıkış saatlerini, fazla mesaiyi, gece vardiyasını ve izinleri takvimde tut; aylık toplam saatleri otomatik gör."),
 "fiyat-takip-defteri": ("Ürün Fiyat Takip Defteri | Kolayı Var", "Takip ettiğin ürünlerin fiyatını mağaza ve tarihle kaydet; en düşük ve en yüksek fiyatı, değişimi ve grafiği yalnızca kendi kayıtlarından gör."),
 "ev-isleri-cizelgesi": ("Ev İşleri Paylaşım Çizelgesi | Kolayı Var", "Ev işlerini aile ya da ev arkadaşlarıyla adil paylaş; sıra her gün, hafta ya da ayda kendiliğinden döner, kimde ne olduğu tek bakışta görünür."),
 "yol-trafik-durumu": ("Yol ve Trafik Durumu: Resmî Canlı Haritalar | Kolayı Var", "Karayolları ve büyükşehirlerin resmî canlı trafik sayfaları ile İBB açık verisinden günlük İstanbul trafik indeksi. Veri otomatik güncellenir."),
 "aile-takvimi": ("Aile Takvimi: Doğum Günleri ve Randevular | Kolayı Var", "Doğum günlerini, yıl dönümlerini, okul ve doktor randevularını tek takvimde tut; kaç yaşına gireceğini gör, telefon takvimine aktar."),
 "kesinti-merkezi": ("Elektrik, Su ve Doğalgaz Kesintisi | Kolayı Var", "İlindeki elektrik dağıtım şirketini ve su–doğalgaz kuruluşlarını bul, planlı kesinti sayfalarına git. Arıza: 185 su, 186 elektrik, 187 doğalgaz."),
 "arac-bakim-takibi": ("Araç Bakım Takibi: Muayene, Sigorta, Yağ | Kolayı Var", "Muayene, sigorta, kasko, MTV, yağ ve lastik değişimi ile masraflarını kaydet; tarih ve kilometreye göre yaklaşanları gör. Plaka sunucuya gitmez."),
 "ev-stok-skt-takibi": ("Ev Stok ve Son Kullanma Tarihi Takibi | Kolayı Var", "Evdeki ürünlerin miktarını ve son kullanma tarihlerini takip et; tarihi yaklaşanları gör, azalanları tek dokunuşla alışveriş listesine ekle."),
 "namaz-vakitleri": (None, "81 il için bugünün imsak, güneş, öğle, ikindi, akşam ve yatsı vakitleri, sıradaki vakte kalan süre ve aylık imsakiye; Diyanet yöntemiyle otomatik."),
 "bugun-ne-giysem": (None, "Şehrindeki gerçek sıcaklık, yağış, rüzgâr ve UV'ye göre bugün ne giyeceğini söyler; iş, spor, gezi ve özel gün için ipuçları. Otomatik güncellenir."),
 "resmi-tatiller": (None, "2027 resmî tatilleri ve bayramları: Ramazan Bayramı 9–11 Mart, Kurban Bayramı 16–19 Mayıs; hangi güne denk geldikleri ve köprü günleri."),
 "en/medication-schedule": (None, "Enter the medicines your doctor prescribed with their times; see today's schedule hour by hour, print it and track end dates. Never suggests doses."),
 "en/envelope-budget": (None, "Set a monthly limit (envelope) for each spending category and log spending; see what is left, what you can spend per day and any overspend."),
 "en/shopping-list": (None, "A shopping list that groups items by aisle, lets you tick them off and compares the estimated total with your budget. Data stays on your device."),
 "en/pantry-tracker": (None, "Track stock and use-by dates in your kitchen, fridge and cupboards; spot items close to their date and add low items to your shopping list."),
 "en/my-day": (None, "Weather and what to wear, upcoming payments and birthdays, your favourite tools and a note for the day on one screen. Data stays on your device."),
 "en/career-hub": (None, "Track job applications by status, see the dates of your next steps and prepare for interviews with a checklist linked to the resume builder."),
 "en/payment-calendar": (None, "See rent, bills, instalments and paydays on a calendar; repeating payments move forward automatically. Export reminders to your phone (.ics)."),
 "en/what-to-wear": (None, "What to wear today based on the real temperature, rain, wind and UV in your city, with tips for work, exercise and occasions. Updates automatically."),
 "en/meter-readings": (None, "Log electricity, gas and water meter readings; see usage between readings, the daily average and the unit cost before your bill arrives."),
}
for _p in PAGES:
    if _p["slug"] in FIX:
        t, d = FIX[_p["slug"]]
        if t: _p["title"] = t
        if d: _p["desc"] = d
