"""Günlük kullanım uygulamalarının sayfa içerikleri (build_new_apps.py tarafından kullanılır)."""

def io(prefix, l, csv=False):
    t = {"tr": ("Yedeği indir", "Yedeği yükle", "CSV indir"), "en": ("Download backup", "Load backup", "Download CSV")}[l]
    return (f'<div class="kv-io"><button type="button" class="btn ghost sm" id="{prefix}-export">{t[0]}</button>'
            + (f'<button type="button" class="btn ghost sm" id="{prefix}-csv">{t[2]}</button>' if csv else "")
            + f'<label class="btn ghost sm cv-file">{t[1]}<input type="file" id="{prefix}-import" accept="application/json,.json" class="sr-only"></label></div>')

PRIV = {"tr": "Veriler yalnızca bu cihazın tarayıcısında saklanır; hesap açman gerekmez ve hiçbir bilgi sunucuya gönderilmez. Tarayıcı verilerini silersen kayıtlar da silinir; bu yüzden ara sıra <b>Yedeği indir</b> düğmesiyle bir kopya almanı öneririz. Yedeği başka bir cihazda <b>Yedeği yükle</b> ile açabilirsin.",
        "en": "Your data is stored only in this browser on this device; there is no account and nothing is sent to a server. Clearing browser data also clears your entries, so download a backup now and then with <b>Download backup</b>. You can open it on another device with <b>Load backup</b>."}

def art(l, h1, body):
    h2 = {"tr": "Verilerin nerede saklanıyor?", "en": "Where is your data stored?"}[l]
    return f"<article>{body}<h2>{h2}</h2><p>{PRIV[l]}</p></article>"

PAGES = []

# ------------------------------------------------------------ Kelime kartları
def fc(l):
    t = {"tr": dict(deck="Deste", newd="Yeni deste adı", add="Deste oluştur", deld="Desteyi sil", front="Ön yüz (kelime / soru)", back="Arka yüz (anlam / cevap)",
                    save="Kartı ekle", bulk="Toplu ekle (her satıra: ön ; arka)", bulkb="Satırları ekle", start="Tekrara başla", show="Cevabı göster", knew="Bildim", forgot="Bilemedim",
                    cards="Kartlar", keys="Klavye: boşluk = çevir, 1 = bilemedim, 2 = bildim", ph="Örn. apple ; elma"),
         "en": dict(deck="Deck", newd="New deck name", add="Create deck", deld="Delete deck", front="Front (word / question)", back="Back (meaning / answer)",
                    save="Add card", bulk="Add many (one per line: front ; back)", bulkb="Add lines", start="Start review", show="Show answer", knew="I knew it", forgot="I didn't know",
                    cards="Cards", keys="Keyboard: space = flip, 1 = didn't know, 2 = knew it", ph="e.g. elma ; apple")}[l]
    return f'''<div class="box">
<div class="fields"><div class="field"><label for="fc-deck">{t["deck"]}</label><select id="fc-deck"></select></div>
<div class="field"><label for="fc-deckname">{t["newd"]}</label><input id="fc-deckname" maxlength="60"></div></div>
<div class="sp-actions"><button type="button" class="btn ghost sm" id="fc-newdeck">{t["add"]}</button><button type="button" class="btn ghost sm" id="fc-deldeck">{t["deld"]}</button></div>
<div id="fc-stats" class="kv-panel" aria-live="polite"></div>
<button type="button" class="btn" id="fc-start">{t["start"]}</button>
<section id="fc-study" class="fc-study" hidden><div id="fc-card" class="fc-card" aria-live="polite"></div>
<div id="fc-actions" class="sp-actions"><button type="button" class="btn" id="fc-show">{t["show"]}</button><button type="button" class="btn ghost" id="fc-forgot" hidden>{t["forgot"]}</button><button type="button" class="btn" id="fc-knew" hidden>{t["knew"]}</button></div>
<p class="note">{t["keys"]}</p></section>
<form id="fc-form" class="fields kv-addrow"><div class="field"><label for="fc-front">{t["front"]}</label><input id="fc-front" maxlength="200" required></div>
<div class="field"><label for="fc-back">{t["back"]}</label><input id="fc-back" maxlength="400" required></div><button class="btn" type="submit">{t["save"]}</button></form>
<details class="kv-more"><summary>{t["bulk"]}</summary><label for="fc-bulk" class="sr-only">{t["bulk"]}</label><textarea id="fc-bulk" rows="5" placeholder="{t["ph"]}"></textarea><button type="button" class="btn ghost sm" id="fc-bulkadd">{t["bulkb"]}</button></details>
<p id="fc-msg" class="note" aria-live="polite"></p>
<h2 class="sp-sub">{t["cards"]}</h2><ul id="fc-list" class="kv-list"></ul>
{io("fc", l)}</div>'''

PAGES += [
 dict(lang="tr", slug="kelime-kartlari", alt="en/flashcards", icon="🃏", cat=("Eğitim ve Sınav", "/egitim-ve-sinav/"),
      title="Kelime Kartları: Aralıklı Tekrarla Ezberle | Kolayı Var", h1="Kelime Kartları",
      desc="Kendi kelime ve bilgi kartlarını oluştur, Leitner kutu sistemiyle her gün yalnızca zamanı gelen kartları tekrar et. Ücretsiz, kayıt yok, veriler cihazında.",
      lede="Kendi kartlarını oluştur; sistem hangi kartın bugün sorulacağını aralıklı tekrar mantığıyla belirlesin. Günde birkaç dakika yeter.",
      main=fc("tr"), js=["kv-store.js", "flashcards.js"], faq=("Sık sorulanlar", [
        ("Bir kartı ne zaman tekrar görürüm?", "Bildiğin kart bir üst kutuya geçer ve 1, 2, 4, 8 veya 16 gün sonra yeniden sorulur. Bilemediğin kart ilk kutuya döner ve aynı tekrarın sonunda bir kez daha karşına çıkar."),
        ("Kartları toplu ekleyebilir miyim?", "Evet. Toplu ekle alanına her satıra bir kart gelecek şekilde 'ön yüz ; arka yüz' yaz. Noktalı virgül yerine sekme de kullanabilirsin; böylece bir tablodan kopyalanan iki sütun doğrudan eklenir."),
        ("Sadece İngilizce kelimeler için mi?", "Hayır. Ön ve arka yüze istediğin her şeyi yazabilirsin: formüller, tarih bilgileri, başkentler, ilaç adları ya da sınav notları.")]),
      art=art("tr", "Kelime Kartları", '''<h2>Aralıklı tekrar neden işe yarar?</h2>
<p>Bir bilgiyi unutmak üzereyken yeniden hatırlamaya çalışmak, onu her seferinde daha uzun süre akılda tutmanı sağlar. Bu araç, Alman bilim yazarı Sebastian Leitner'in kâğıt kartlarla tarif ettiği kutu sistemini dijital olarak uygular. Her kart beş kutudan birinde durur. Doğru bildiğin kart bir sonraki kutuya geçer ve tekrar aralığı uzar; bilemediğin kart ilk kutuya döner.</p>
<p>Böylece zaten bildiğin kartlarla vakit kaybetmez, zorlandığın kartlara daha sık dönersin. Ekrandaki kutu çubukları, kartlarının ne kadarının kalıcı hale geldiğini gösterir: beşinci kutuda biriken kartlar artık uzun aralıklarla sorulur.</p>
<h2>Daha verimli çalışmak için</h2>
<p>Kartları kısa tut: bir kartta tek bilgi olsun. Cevabı görmeden önce gerçekten hatırlamaya çalış, sonra kendine dürüst davran. Her gün aynı saatte birkaç dakikalık tekrar, haftada bir yapılan uzun bir çalışmadan daha etkilidir. Günlük seri sayacı, düzenini korumana yardım eder.</p>''')),
 dict(lang="en", slug="en/flashcards", alt="kelime-kartlari", icon="🃏", cat=("Education & Exams", "/en/education-and-exams/"),
      title="Flashcards with Spaced Repetition (Leitner System)", h1="Flashcards",
      desc="Create your own flashcard decks and review only the cards that are due each day with the Leitner box system. Free, no sign-up, data stays on your device.",
      lede="Make your own cards and let the app decide which ones are due today using spaced repetition. A few minutes a day is enough.",
      main=fc("en"), js=["kv-store.js", "flashcards.js"], faq=("Frequently asked questions", [
        ("When will I see a card again?", "A card you know moves up a box and returns after 1, 2, 4, 8 or 16 days. A card you miss goes back to the first box and comes up once more at the end of the same session."),
        ("Can I add many cards at once?", "Yes. In Add many, write one card per line as 'front ; back'. A tab also works, so two columns copied from a spreadsheet can be pasted directly."),
        ("Is it only for vocabulary?", "No. You can put anything on the cards: formulas, dates, capitals, terms or exam notes.")]),
      art=art("en", "Flashcards", '''<h2>Why spaced repetition works</h2>
<p>Recalling something just as you are about to forget it makes the memory last longer each time. This tool applies the box system that science writer Sebastian Leitner described for paper cards. Every card sits in one of five boxes. A card you know moves to the next box and its review interval grows; a card you miss goes back to the first box.</p>
<p>That way you spend little time on cards you already know and return more often to the hard ones. The box bars show how much of your deck has become solid: cards in box five are only asked at long intervals.</p>
<h2>Getting more out of it</h2>
<p>Keep cards short, with one fact per card. Try to genuinely recall the answer before revealing it, and mark yourself honestly. A few minutes at the same time every day beats one long session a week, and the streak counter helps you keep the habit.</p>''')),
]

# ------------------------------------------------------------ Geri sayım
def cd(l):
    t = {"tr": dict(name="Ne için?", ph="Örn. YKS, doğum günü, tatil", date="Tarih", time="Saat (isteğe bağlı)", em="Simge", add="Geri sayım ekle"),
         "en": dict(name="What for?", ph="e.g. final exam, birthday, holiday", date="Date", time="Time (optional)", em="Icon", add="Add countdown")}[l]
    ems = "".join(f'<option value="{e}">{e}</option>' for e in ["🎓", "📚", "🎂", "✈️", "🏖️", "💍", "🎉", "🏃", "💼", "⭐"])
    return f'''<div class="box"><div id="cd-shared" class="kv-panel" hidden></div>
<form id="cd-form" class="fields kv-addrow"><div class="field"><label for="cd-name">{t["name"]}</label><input id="cd-name" maxlength="80" placeholder="{t["ph"]}" required></div>
<div class="field"><label for="cd-date">{t["date"]}</label><input id="cd-date" type="date" required></div>
<div class="field"><label for="cd-time">{t["time"]}</label><input id="cd-time" type="time"></div>
<div class="field"><label for="cd-emoji">{t["em"]}</label><select id="cd-emoji">{ems}</select></div>
<button class="btn" type="submit">{t["add"]}</button></form>
<p id="cd-msg" class="note" aria-live="polite"></p>
<ul id="cd-list" class="cd-list"></ul>
{io("cd", l)}</div>'''

PAGES += [
 dict(lang="tr", slug="geri-sayim", alt="en/countdown", icon="⏳", cat=("Günlük Yaşam", "/gunluk-yasam-kategori/"),
      title="Geri Sayım: Sınav ve Etkinliğe Kaç Gün Kaldı? | Kolayı Var", h1="Geri Sayım",
      desc="Sınav, doğum günü, tatil veya teslim tarihine kaç gün, saat ve iş günü kaldığını gör. Birden çok geri sayım tut, bağlantıyla paylaş. Ücretsiz, kayıt yok.",
      lede="Önemli tarihlerini ekle; kaç gün, saat ve iş günü kaldığını tek ekranda gör. Sayaçlar her girişinde güncel.",
      main=cd("tr"), js=["kv-store.js", "countdown.js"], faq=("Sık sorulanlar", [
        ("Sınav tarihleri otomatik geliyor mu?", "Hayır. Resmî sınav tarihleri değişebildiği için tarihi sen girersin. Güncel tarihi ÖSYM, MEB veya okulunun duyurusundan kontrol etmeni öneririz."),
        ("İş günü nasıl hesaplanıyor?", "Bugünden sonraki günlerden hedef güne kadar olan pazartesi–cuma günleri sayılır. Resmî tatiller ayrıca düşülmez."),
        ("Geri sayımı arkadaşımla paylaşabilir miyim?", "Evet. Bağlantıyı kopyala düğmesi, adı ve tarihi adresin içine koyar. Bağlantıyı açan kişi sayacı görür ve isterse kendi listesine ekler.")]),
      art=art("tr", "Geri Sayım", '''<h2>Neler yapabilirsin?</h2>
<p>İstediğin kadar geri sayım ekleyebilirsin. Liste her zaman en yakın tarih en üstte olacak şekilde sıralanır; geçmiş tarihler listenin sonuna iner ve ne kadar zaman geçtiğini gösterir. İki haftadan uzak tarihler için kaç hafta ve kaç iş günü kaldığı da yazılır. Bu, özellikle sınav hazırlığında haftalık hedef koymayı kolaylaştırır.</p>
<p>Saat girersen sayaç dakikası dakikasına işler; girmezsen günün başlangıcı esas alınır. Hedef gün geldiğinde sayacın yerinde "Bugün!" yazar.</p>
<h2>Sınav hazırlığında kullanmak</h2>
<p>Sınavına kalan süreyi görmek, çalışma planını gerçekçi kurmana yardım eder. Kalan günleri <a href="/sinav-calisma-planlayici/">Sınav Çalışma Planlayıcısı</a> ile gün gün plana dönüştürebilir, çözdüğün soruları <a href="/soru-takip/">Günlük Soru Takipçisi</a> ile kaydedebilirsin.</p>''')),
 dict(lang="en", slug="en/countdown", alt="geri-sayim", icon="⏳", cat=("Daily Life", "/en/daily-life/"),
      title="Countdown: Days Left Until Your Exam or Event", h1="Countdown",
      desc="See how many days, hours and weekdays are left until an exam, birthday, trip or deadline. Keep several countdowns and share them by link. Free, no sign-up.",
      lede="Add the dates that matter and see the days, hours and weekdays left on one screen. Everything is up to date whenever you open it.",
      main=cd("en"), js=["kv-store.js", "countdown.js"], faq=("Frequently asked questions", [
        ("Are exam dates added automatically?", "No. Official dates can change, so you enter the date yourself. Check the current date with your school or the exam board."),
        ("How are weekdays counted?", "Monday to Friday days from tomorrow up to the target day are counted. Public holidays are not subtracted."),
        ("Can I share a countdown?", "Yes. Copy link puts the name and date in the address. Anyone who opens it sees the countdown and can add it to their own list.")]),
      art=art("en", "Countdown", '''<h2>What you can do</h2>
<p>Add as many countdowns as you like. The nearest date is always at the top; past dates move to the end and show how long ago they were. For dates more than two weeks away you also see the number of weeks and weekdays left, which makes weekly goals easier to set.</p>
<p>If you add a time, the counter runs to the minute; otherwise the start of the day is used. On the day itself the counter simply says "Today!".</p>
<h2>Using it for exams</h2>
<p>Seeing the time left helps you plan realistically. Turn the remaining days into a daily schedule with the <a href="/en/study-planner/">Exam Study Planner</a> and log your practice with the <a href="/en/practice-question-tracker/">Practice Question Tracker</a>.</p>''')),
]

# ------------------------------------------------------------ Ders programı
def tt(l):
    t = {"tr": dict(set="Program ayarları", start="İlk ders başlangıcı", len="Ders süresi (dk)", brk="Teneffüs (dk)", la="Öğle arası kaçıncı dersten sonra", lunch="Öğle arası (dk)",
                    count="Günlük ders sayısı", days="Gün sayısı", d5="5 (Pzt–Cum)", d6="6 (Cumartesi dahil)", d7="7 (her gün)", print="Yazdır / PDF", clear="Programı temizle", help="Hücreye dersin adını yaz; aynı ad aynı renkle gösterilir."),
         "en": dict(set="Timetable settings", start="First lesson starts", len="Lesson length (min)", brk="Break (min)", la="Lunch after lesson no.", lunch="Lunch break (min)",
                    count="Lessons per day", days="Days", d5="5 (Mon–Fri)", d6="6 (incl. Saturday)", d7="7 (every day)", print="Print / PDF", clear="Clear timetable", help="Type a course name in a cell; the same name always gets the same colour.")}[l]
    return f'''<div class="box"><div id="tt-today" class="kv-panel tt-today" aria-live="polite"></div>
<details class="kv-more"><summary>{t["set"]}</summary><form id="tt-settings" class="fields">
<div class="field"><label for="tt-start">{t["start"]}</label><input id="tt-start" type="time"></div>
<div class="field"><label for="tt-len">{t["len"]}</label><input id="tt-len" type="number" min="10" max="120" inputmode="numeric"></div>
<div class="field"><label for="tt-brk">{t["brk"]}</label><input id="tt-brk" type="number" min="0" max="60" inputmode="numeric"></div>
<div class="field"><label for="tt-lunchAfter">{t["la"]}</label><input id="tt-lunchAfter" type="number" min="0" max="12" inputmode="numeric"></div>
<div class="field"><label for="tt-lunch">{t["lunch"]}</label><input id="tt-lunch" type="number" min="0" max="120" inputmode="numeric"></div>
<div class="field"><label for="tt-count">{t["count"]}</label><input id="tt-count" type="number" min="1" max="12" inputmode="numeric"></div>
<div class="field"><label for="tt-days">{t["days"]}</label><select id="tt-days"><option value="5">{t["d5"]}</option><option value="6">{t["d6"]}</option><option value="7">{t["d7"]}</option></select></div>
</form></details>
<p class="note">{t["help"]}</p>
<div id="tt-grid" class="tt-wrap"></div><datalist id="tt-courses"></datalist>
<div class="sp-actions"><button type="button" class="btn" id="tt-print">{t["print"]}</button><button type="button" class="btn ghost" id="tt-clear">{t["clear"]}</button></div>
{io("tt", l)}</div>'''

PAGES += [
 dict(lang="tr", slug="ders-programi", alt="en/class-timetable", icon="🗒️", cat=("Eğitim ve Sınav", "/egitim-ve-sinav/"),
      title="Haftalık Ders Programı Oluşturucu | Kolayı Var", h1="Haftalık Ders Programı",
      desc="Ders saatlerini ve teneffüsleri ayarla, haftalık ders programını doldur, renkli olarak yazdır. Bugün hangi dersin olduğunu ve sıradaki dersi anında gör.",
      lede="Okulunun saatlerine göre ders programını bir kez hazırla; her açtığında şu anki ve sıradaki dersi en üstte gör.",
      main=tt("tr"), js=["kv-store.js", "timetable.js"], faq=("Sık sorulanlar", [
        ("Ders saatleri okulumdan farklıysa?", "Program ayarlarından ilk dersin başlangıç saatini, ders ve teneffüs sürelerini, öğle arasının yerini ve günlük ders sayısını değiştirebilirsin. Saatler otomatik yeniden hesaplanır."),
        ("Cumartesi kursunu da ekleyebilir miyim?", "Evet. Gün sayısını 6 veya 7 seçersen cumartesi ve pazar sütunları da eklenir."),
        ("Programı nasıl yazdırırım?", "Yazdır / PDF düğmesi yalnızca program tablosunu yazdırır. Yazdırma penceresinde 'PDF olarak kaydet'i seçerek dosya da alabilirsin.")]),
      art=art("tr", "Ders Programı", '''<h2>Nasıl kullanılır?</h2>
<p>Önce <b>Program ayarları</b>ndan okulunun ilk ders saatini, ders ve teneffüs sürelerini gir. Ardından tablodaki hücrelere dersin adını, istersen alt satıra derslik ya da öğretmen adını yaz. Aynı adı taşıyan dersler aynı renge boyanır, böylece haftanın dağılımı bir bakışta görünür. Daha önce yazdığın ders adları yazarken öneri olarak çıkar.</p>
<p>Sayfanın en üstündeki bölüm bugünün derslerini gösterir: o an süren dersi, bitiş saatini ve sıradaki dersi. Sabah çantanı hazırlarken ya da teneffüste hangi sınıfa gideceğini kontrol ederken işini kolaylaştırır.</p>
<h2>Ders dışı çalışma için</h2>
<p>Programı yalnızca okul için değil, dershane, kurs ya da kendi çalışma saatlerin için de kullanabilirsin. Sınava yönelik gün gün plan için <a href="/sinav-calisma-planlayici/">Sınav Çalışma Planlayıcısı</a>na göz at.</p>''')),
 dict(lang="en", slug="en/class-timetable", alt="ders-programi", icon="🗒️", cat=("Education & Exams", "/en/education-and-exams/"),
      title="Weekly Class Timetable Maker (Printable)", h1="Weekly Class Timetable",
      desc="Set lesson times and breaks, fill in your weekly class timetable and print it in colour. See today's current and next lesson at a glance. Free, no sign-up.",
      lede="Set up your timetable once to match your school's times; every time you open it, the current and next lesson are at the top.",
      main=tt("en"), js=["kv-store.js", "timetable.js"], faq=("Frequently asked questions", [
        ("My school's times are different. Can I change them?", "Yes. In Timetable settings you can change the first lesson time, lesson and break lengths, where lunch falls and the number of lessons. Times are recalculated automatically."),
        ("Can I add Saturday classes?", "Yes. Choose 6 or 7 days to add Saturday and Sunday columns."),
        ("How do I print it?", "Print / PDF prints only the timetable. Choose 'Save as PDF' in the print dialog to get a file.")]),
      art=art("en", "Timetable", '''<h2>How to use it</h2>
<p>Start in <b>Timetable settings</b> with your school's first lesson time and the length of lessons and breaks. Then type each course name into the grid, and optionally the room or teacher underneath. Courses with the same name share a colour, so the shape of your week is visible at a glance, and names you have already used are suggested as you type.</p>
<p>The panel at the top shows today's lessons: what is on now, when it ends and what comes next. It is handy when packing your bag in the morning or checking where to go between lessons.</p>
<h2>Beyond school</h2>
<p>You can also use it for tutoring, courses or your own study hours. For a day-by-day exam plan, see the <a href="/en/study-planner/">Exam Study Planner</a>.</p>''')),
]

# ------------------------------------------------------------ Soru takipçisi
def qt(l):
    t = {"tr": dict(date="Tarih", subj="Ders", q="Çözülen soru", c="Doğru", w="Yanlış", add="Kaydet", goal="Günlük soru hedefi", rec="Son kayıtlar", subjh="Ders bazında", ph="Örn. Matematik"),
         "en": dict(date="Date", subj="Subject", q="Questions solved", c="Correct", w="Wrong", add="Save", goal="Daily question goal", rec="Recent entries", subjh="By subject", ph="e.g. Maths")}[l]
    return f'''<div class="box"><div id="qt-today" class="kv-panel qt-head" aria-live="polite"></div>
<form id="qt-form" class="fields kv-addrow"><div class="field"><label for="qt-date">{t["date"]}</label><input id="qt-date" type="date"></div>
<div class="field"><label for="qt-subj">{t["subj"]}</label><input id="qt-subj" list="qt-subj-list" maxlength="40" placeholder="{t["ph"]}" required></div>
<div class="field"><label for="qt-q">{t["q"]}</label><input id="qt-q" type="number" min="1" max="2000" inputmode="numeric" required></div>
<div class="field"><label for="qt-c">{t["c"]}</label><input id="qt-c" type="number" min="0" max="2000" inputmode="numeric"></div>
<div class="field"><label for="qt-w">{t["w"]}</label><input id="qt-w" type="number" min="0" max="2000" inputmode="numeric"></div>
<button class="btn" type="submit">{t["add"]}</button></form><datalist id="qt-subj-list"></datalist>
<p id="qt-msg" class="note" aria-live="polite"></p>
<div class="field qt-goal"><label for="qt-goal">{t["goal"]}</label><input id="qt-goal" type="number" min="1" max="2000" inputmode="numeric"></div>
<div id="qt-chart" class="qt-chart"></div>
<h2 class="sp-sub">{t["subjh"]}</h2><div id="qt-subjects" class="tt-wrap"></div>
<h2 class="sp-sub">{t["rec"]}</h2><ul id="qt-log" class="kv-list"></ul>
{io("qt", l, csv=True)}</div>'''

PAGES += [
 dict(lang="tr", slug="soru-takip", alt="en/practice-question-tracker", icon="✅", cat=("Eğitim ve Sınav", "/egitim-ve-sinav/"),
      title="Günlük Soru Takipçisi: Çözdüğün Soruları Kaydet | Kolayı Var", h1="Günlük Soru Takipçisi",
      desc="Her gün çözdüğün soruları ders ders kaydet; günlük hedef, seri, doğruluk oranı, net ve son 30 günlük grafikle ilerlemeni gör. CSV olarak dışa aktar.",
      lede="Çözdüğün soruları ders ders kaydet; günlük hedefini, serini ve hangi derste ne kadar doğru yaptığını tek ekranda gör.",
      main=qt("tr"), js=["kv-store.js", "question-tracker.js"], faq=("Sık sorulanlar", [
        ("Net nasıl hesaplanıyor?", "Ders tablosundaki net, doğru sayısından yanlış sayısının dörtte biri çıkarılarak bulunur. Bu, YKS ve KPSS gibi dört yanlışın bir doğruyu götürdüğü sınavlardaki yaygın kuraldır; kendi sınavının kuralını kontrol et."),
        ("Seri ne anlama geliyor?", "Günlük hedefine ulaştığın ardışık gün sayısıdır. Bugün hedefe henüz ulaşmadıysan seri dünden geriye doğru sayılır; böylece gün içinde sıfırlanmış görünmez."),
        ("Kayıtlarımı Excel'de açabilir miyim?", "Evet. CSV indir düğmesi tüm kayıtları noktalı virgülle ayrılmış bir dosya olarak verir; Excel ve Google E-Tablolar bu dosyayı açar.")]),
      art=art("tr", "Soru Takipçisi", '''<h2>Neden soru sayını takip etmelisin?</h2>
<p>Sınav hazırlığında "çok çalıştım" hissi ile gerçekte yapılan iş arasında fark olabilir. Çözdüğün soruları her gün kaydetmek, hem düzenini görünür kılar hem de hangi derste zorlandığını sayılarla gösterir. Ders bazındaki doğruluk oranı düşük kalan konular, tekrar listenin başına yazılmayı hak eder.</p>
<p>Son 30 günlük grafik, hedefi tutturduğun günleri farklı renkle gösterir. Boş kalan günleri görmek, haftalık ritmini ayarlamana yardım eder. Hedefini kendi temponla belirle: gerçekçi bir hedefi her gün tutturmak, ulaşılması zor bir hedefi ara sıra yakalamaktan daha iyi sonuç verir.</p>
<h2>Diğer araçlarla birlikte</h2>
<p>Tam deneme sınavı netlerini <a href="/deneme-takip/">Deneme Takip Defteri</a>nde, kalan günleri <a href="/geri-sayim/">Geri Sayım</a>da tutabilirsin.</p>''')),
 dict(lang="en", slug="en/practice-question-tracker", alt="soru-takip", icon="✅", cat=("Education & Exams", "/en/education-and-exams/"),
      title="Practice Question Tracker: Daily Goal and Accuracy", h1="Practice Question Tracker",
      desc="Log the practice questions you solve each day by subject and track your daily goal, streak, accuracy and a 30-day chart. Export to CSV. Free and private.",
      lede="Log your practice questions by subject and see your daily goal, streak and accuracy per subject on one screen.",
      main=qt("en"), js=["kv-store.js", "question-tracker.js"], faq=("Frequently asked questions", [
        ("How is the net score calculated?", "Net is correct answers minus a quarter of wrong answers, the rule used by exams where four wrong answers cancel one correct answer. Check the rule of your own exam."),
        ("What does the streak mean?", "It is the number of consecutive days you reached your daily goal. If you have not reached it yet today, the streak is counted from yesterday, so it does not look reset during the day."),
        ("Can I open my entries in Excel?", "Yes. Download CSV gives all entries as a semicolon-separated file that Excel and Google Sheets can open.")]),
      art=art("en", "Question Tracker", '''<h2>Why track your practice?</h2>
<p>When preparing for an exam, the feeling of having worked hard can differ from the work actually done. Logging questions every day makes your routine visible and shows, in numbers, which subjects need attention. Subjects with low accuracy deserve a place at the top of your revision list.</p>
<p>The 30-day chart highlights the days you met your goal, so gaps in your week stand out. Set a goal that fits your pace: meeting a realistic goal every day works better than hitting an ambitious one now and then.</p>
<h2>Works well with</h2>
<p>Keep track of the time left with the <a href="/en/countdown/">Countdown</a> and plan topics with the <a href="/en/study-planner/">Exam Study Planner</a>.</p>''')),
]

# ------------------------------------------------------------ Yemek planı
def mp(l):
    t = {"tr": dict(plan="Bu haftanın planı", help="Hücreye yemek adını yaz ya da listeden seç. Malzemesi kayıtlı yemekler alışveriş listesine otomatik eklenir.", shop="Alışveriş listesi", copy="Listeyi kopyala",
                    rec="Yemeklerim", rn="Yemek adı", ri="Malzemeler (her satıra bir tane)", rs="Yemeği kaydet", clear="Planı temizle", print="Yazdır"),
         "en": dict(plan="This week's plan", help="Type a meal name in a cell or pick one from the list. Ingredients of saved meals are added to the shopping list automatically.", shop="Shopping list", copy="Copy list",
                    rec="My meals", rn="Meal name", ri="Ingredients (one per line)", rs="Save meal", clear="Clear plan", print="Print")}[l]
    return f'''<div class="box"><h2 class="sp-sub">{t["plan"]}</h2><p class="note">{t["help"]}</p>
<div id="mp-grid" class="tt-wrap"></div><datalist id="mp-names"></datalist>
<div class="sp-actions"><button type="button" class="btn ghost sm" id="mp-print">{t["print"]}</button><button type="button" class="btn ghost sm" id="mp-clear">{t["clear"]}</button></div>
<div class="mp-cols"><section><h2 class="sp-sub">{t["shop"]}</h2><ul id="mp-shop" class="mp-shop"></ul>
<button type="button" class="btn" id="mp-copy">{t["copy"]}</button><p id="mp-msg" class="note" aria-live="polite"></p></section>
<section><h2 class="sp-sub">{t["rec"]}</h2><ul id="mp-recipes" class="kv-list"></ul>
<form id="mp-rform"><div class="field"><label for="mp-rname">{t["rn"]}</label><input id="mp-rname" maxlength="60" required></div>
<div class="field"><label for="mp-ring">{t["ri"]}</label><textarea id="mp-ring" rows="4"></textarea></div><button class="btn ghost" type="submit">{t["rs"]}</button></form></section></div>
{io("mp", l)}</div>'''

PAGES += [
 dict(lang="tr", slug="haftalik-yemek-plani", alt="en/meal-planner", icon="🍲", cat=("Günlük Yaşam", "/gunluk-yasam-kategori/"),
      title="Haftalık Yemek Planı ve Alışveriş Listesi | Kolayı Var", h1="Haftalık Yemek Planı",
      desc="Haftanın kahvaltı, öğle ve akşam yemeklerini planla; kayıtlı yemeklerin malzemelerinden alışveriş listesi otomatik oluşsun. Kopyala, işaretle, yazdır.",
      lede="Haftanın yemeklerini planla, alışveriş listesi kendiliğinden çıksın. Kendi yemeklerini malzemeleriyle bir kez kaydetmen yeterli.",
      main=mp("tr"), js=["kv-store.js", "meal-planner.js"], faq=("Sık sorulanlar", [
        ("Alışveriş listesi nasıl oluşuyor?", "Plana yazdığın yemek, Yemeklerim bölümünde kayıtlıysa malzemeleri listeye eklenir. Aynı malzeme birden çok yemekte geçiyorsa yanında kaç kez gerektiği yazar."),
        ("Miktar hesaplıyor mu?", "Hayır. Malzemeler senin yazdığın şekliyle listelenir; kaç kişilik pişireceğine göre miktarı sen belirlersin."),
        ("Listeyi telefonuma nasıl alırım?", "Listeyi kopyala düğmesi işaretlemediğin malzemeleri metin olarak kopyalar; mesaj ya da not uygulamasına yapıştırabilirsin.")]),
      art=art("tr", "Yemek Planı", '''<h2>Plan yapmak neden kolaylaştırır?</h2>
<p>"Bugün ne pişirsem?" sorusunu haftada bir kez cevaplamak, her akşam yeniden düşünmekten daha az yorucudur. Haftalık plan, alışverişi tek seferde yapmanı, evde olanı değerlendirmeni ve son dakika dışarıdan sipariş ihtiyacını azaltmanı sağlar.</p>
<p>Araç birkaç örnek yemekle başlar; bunları düzenleyebilir ya da silebilirsin. Kendi yemeklerini malzemeleriyle bir kez kaydettikten sonra plana yazman yeterli: alışveriş listesi alfabetik olarak oluşur ve aldıklarını işaretledikçe kopyalanan metinden çıkar. Kayıtlı olmayan bir yemek yazarsan hücre işaretlenir ve malzemelerini eklemen hatırlatılır.</p>
<h2>Fikir lazımsa</h2>
<p>Evdeki malzemelere göre öneri için <a href="/bugun-ne-yesem/">Bugün Ne Yesem?</a> aracını, harcamalarını takip etmek için <a href="/gelir-gider-takibi/">Gelir Gider Takibi</a>ni kullanabilirsin.</p>''')),
 dict(lang="en", slug="en/meal-planner", alt="haftalik-yemek-plani", icon="🍲", cat=("Daily Life", "/en/daily-life/"),
      title="Weekly Meal Planner with Automatic Shopping List", h1="Weekly Meal Planner",
      desc="Plan breakfast, lunch and dinner for the week and get a shopping list built from your saved meals' ingredients. Copy, tick off and print. Free and private.",
      lede="Plan the week's meals and let the shopping list build itself. Save your own meals with their ingredients once.",
      main=mp("en"), js=["kv-store.js", "meal-planner.js"], faq=("Frequently asked questions", [
        ("How is the shopping list made?", "If a meal you put in the plan is saved under My meals, its ingredients are added to the list. An ingredient used in several meals shows how many times it is needed."),
        ("Does it calculate quantities?", "No. Ingredients are listed exactly as you wrote them; you decide the quantities for the number of people you cook for."),
        ("How do I get the list on my phone?", "Copy list copies the ingredients you have not ticked as plain text, ready to paste into a message or notes app.")]),
      art=art("en", "Meal Planner", '''<h2>Why plan meals?</h2>
<p>Answering "what shall we cook?" once a week is less tiring than every evening. A weekly plan lets you shop in one trip, use what you already have and reduce last-minute takeaways.</p>
<p>The tool starts with a few sample meals that you can edit or delete. Once your own meals are saved with their ingredients, just type them into the plan: the shopping list appears in alphabetical order, and ticked items are left out of the copied text. If you type a meal that is not saved, the cell is marked as a reminder to add its ingredients.</p>
<h2>Need ideas?</h2>
<p>For colour ideas for tomorrow's outfit, try the <a href="/en/outfit-color-matcher/">Outfit Colour Matcher</a>; to count down to your next trip, use the <a href="/en/countdown/">Countdown</a>.</p>''')),
]
