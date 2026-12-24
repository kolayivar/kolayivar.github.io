-- Giriş, çıkış ve anlık durum. vid: açık sayfanın belleğinde üretilen rastgele sayı; cihaza yazılmaz, kişiyi tanımlamaz.
-- anon=1: ayrıntılı sayım izni vermemiş ziyaretçi; yalnızca sayfa, giriş-çıkış saati ve cihaz türü. Ülke, şehir, tarayıcı, gelinen adres kaydedilmez.
-- anon=0: izin vermiş ziyaretçi; ülke ve yaklaşık şehir Cloudflare ağının bağlantıdan çıkardığı değerdir. IP hiçbir durumda kaydedilmez. İzni reddeden hiç kaydedilmez.
CREATE TABLE IF NOT EXISTS visits (vid TEXT PRIMARY KEY, anon INTEGER NOT NULL DEFAULT 0, path TEXT NOT NULL, pages INTEGER NOT NULL DEFAULT 1, start INTEGER NOT NULL, last INTEGER NOT NULL, ended INTEGER, src TEXT, country TEXT, city TEXT, device TEXT);
CREATE INDEX IF NOT EXISTS visits_last ON visits(last);
ALTER TABLE hits ADD COLUMN anon INTEGER DEFAULT 0;
