-- Temel istatistik: çerezsiz, cihazda hiçbir şey saklamadan, yalnızca günlük toplam sayılar. Ziyaret, oturum ya da kişi satırı yoktur.
-- tur: 'toplam' (k: pv|ziyaret|kullanim|sure), 'saat', 'sayfa', 'arac', 'cihaz', 'kaynak', 'ulke'. n: adet, s: görünür kalınan toplam saniye.
CREATE TABLE IF NOT EXISTS temel (gun TEXT NOT NULL, tur TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (gun, tur, k)) WITHOUT ROWID;
-- Tahmini günlük tekil: HyperLogLog. Adres, günlük rastgele tuzla karılır; yalnızca 256 gözdeki en büyük sıra yazılır. Adres ya da karması yazılmaz, tuz ertesi gün silinir.
CREATE TABLE IF NOT EXISTS temel_goz (gun TEXT NOT NULL, goz INTEGER NOT NULL, v INTEGER NOT NULL, PRIMARY KEY (gun, goz)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS temel_tuz (gun TEXT PRIMARY KEY, tuz TEXT NOT NULL) WITHOUT ROWID;
-- 10 saniyelik işaret sayısı; anlık aktif tahmini için, 10 dakikadan eskisi silinir.
CREATE TABLE IF NOT EXISTS temel_an (dilim INTEGER PRIMARY KEY, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS temel_butce (gun TEXT PRIMARY KEY, yazma INTEGER NOT NULL) WITHOUT ROWID;
-- Geçiş anahtarları (passkey): yalnızca genel anahtar saklanır; parmak izi, yüz ve özel anahtar cihazdan çıkmaz.
CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, email TEXT NOT NULL, alg INTEGER NOT NULL, spki TEXT NOT NULL, sayac INTEGER NOT NULL DEFAULT 0, ad TEXT, created INTEGER NOT NULL, used INTEGER);
CREATE TABLE IF NOT EXISTS pk_soru (rid TEXT PRIMARY KEY, soru TEXT NOT NULL, tur TEXT NOT NULL, email TEXT, exp INTEGER NOT NULL);
