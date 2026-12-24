-- Sadeleştirilmiş ziyaret ölçümü. Yalnızca sayım için ayrıca izin vermiş ziyaretçiler; kişi başına gezinme kaydı yoktur.
-- Eski tablolar (hits, visits, live) olduğu gibi kalır, yeni kayıt almaz.
-- Tek geçici tablo: sekmeye özgü rastgele numara. Hangi sayfanın gezildiği bu tabloya yazılmaz; 30 dakika hareketsizlikten sonra günlük toplama eklenip silinir.
CREATE TABLE IF NOT EXISTS olcum_oturum (sid TEXT PRIMARY KEY, bas INTEGER NOT NULL, son INTEGER NOT NULL, say INTEGER NOT NULL DEFAULT 1, tekil_gun TEXT) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS olcum_gun (gun TEXT PRIMARY KEY, istek INTEGER NOT NULL DEFAULT 0, oturum INTEGER NOT NULL DEFAULT 0, sure INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS olcum_saat (gun TEXT NOT NULL, saat INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (gun, saat)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS olcum_sayfa (gun TEXT NOT NULL, yol TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (gun, yol)) WITHOUT ROWID;
-- ara: ziyaretçinin bir önceki ziyaret gününden bu yana geçen gün (1-30; 31 = ilk ziyaret ya da daha eski). 7 ve 30 günlük tekil sayı kimlik olmadan bundan hesaplanır.
CREATE TABLE IF NOT EXISTS olcum_tekil (gun TEXT NOT NULL, ara INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (gun, ara)) WITHOUT ROWID;
