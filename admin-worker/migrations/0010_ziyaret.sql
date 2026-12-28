-- Ziyaret ölçümü (3. sürüm): çerezsiz, gerçek ziyaretçi / etkileşimsiz / otomatik / panel sahibi ayrımıyla.
-- h: IP ağ öneki ile tarayıcı türünden, her gün değişen ve ertesi gün silinen rastgele tuzla üretilen geçici kod. IP ve tarayıcı bilgisi yazılmaz.
-- z_oturum ve z_sayfa: yalnızca açık oturumlar; son hareketten 30 dakika sonra günlük toplama eklenip silinir.
CREATE TABLE IF NOT EXISTS z_oturum (h TEXT PRIMARY KEY, gun TEXT NOT NULL, bas INTEGER NOT NULL, son INTEGER NOT NULL, gor INTEGER NOT NULL DEFAULT 0, pv INTEGER NOT NULL DEFAULT 0, sn INTEGER NOT NULL DEFAULT 0, etk INTEGER NOT NULL DEFAULT 0, sinif TEXT NOT NULL DEFAULT '', ayr TEXT NOT NULL DEFAULT '{}') WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS z_oturum_son ON z_oturum(son);
CREATE TABLE IF NOT EXISTS z_sayfa (h TEXT NOT NULL, yol TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, sn INTEGER NOT NULL DEFAULT 0, arac INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (h, yol)) WITHOUT ROWID;
-- z_goren: o gün görülen kodlar; ertesi gün sayıya çevrilip silinir. s: 3 gerçek, 2 etkileşimsiz, 1 otomatik, 0 panel sahibi.
CREATE TABLE IF NOT EXISTS z_goren (gun TEXT NOT NULL, h TEXT NOT NULL, s INTEGER NOT NULL, PRIMARY KEY (gun, h)) WITHOUT ROWID;
-- z_gun: kişiye bağlı olmayan günlük toplamlar. sinif: g gerçek, e etkileşimsiz, b otomatik, m panel sahibi.
CREATE TABLE IF NOT EXISTS z_gun (gun TEXT NOT NULL, sinif TEXT NOT NULL, tur TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, sinif, tur, k)) WITHOUT ROWID;
-- z_hll: haftalık ve aylık yaklaşık tekil (HyperLogLog, 1024 göz); içinden kişi ya da kod çıkarılamaz.
CREATE TABLE IF NOT EXISTS z_hll (donem TEXT NOT NULL, goz INTEGER NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (donem, goz)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS z_tuz (donem TEXT PRIMARY KEY, tuz TEXT NOT NULL) WITHOUT ROWID;
-- z_ben: panele o gün giren cihazların kodu; kendi ziyaretlerin ayrılsın diye. Ertesi gün silinir.
CREATE TABLE IF NOT EXISTS z_ben (h TEXT PRIMARY KEY, gun TEXT NOT NULL) WITHOUT ROWID;
-- z_kaynak: ziyaretçi tarayıcısının canlı kaynaklara ulaşıp ulaşamadığı (yalnızca sayı ve saat).
CREATE TABLE IF NOT EXISTS z_kaynak (id TEXT PRIMARY KEY, ok_ts INTEGER, hata_ts INTEGER, art INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
