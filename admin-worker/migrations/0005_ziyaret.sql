-- Giriş, çıkış ve anlık durum. vid: açık sayfanın belleğinde üretilen rastgele sayı; cihaza yazılmaz, kişiyi tanımlamaz.
-- anon=1: izin sorusunu henüz yanıtlamamış ziyaretçi. Şehir, tarayıcı sürümü, gelinen adres ve IP kaydedilmez. İzni reddeden hiç kaydedilmez.
CREATE TABLE IF NOT EXISTS visits (vid TEXT PRIMARY KEY, anon INTEGER NOT NULL DEFAULT 0, path TEXT NOT NULL, pages INTEGER NOT NULL DEFAULT 1, start INTEGER NOT NULL, last INTEGER NOT NULL, ended INTEGER, src TEXT, country TEXT, city TEXT, device TEXT);
CREATE INDEX IF NOT EXISTS visits_last ON visits(last);
ALTER TABLE hits ADD COLUMN anon INTEGER DEFAULT 0;
