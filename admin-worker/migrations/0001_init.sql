-- Kolayı Var yönetim paneli veritabanı (Cloudflare D1). Kişisel veri yok: IP, çerez kimliği veya parmak izi saklanmaz.
CREATE TABLE IF NOT EXISTS hits (            -- sayfa görüntülemeleri (yalnızca analitik izni verenler)
  ts INTEGER NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL, path TEXT NOT NULL, ref TEXT, src TEXT,
  country TEXT, city TEXT, device TEXT, browser TEXT, lang TEXT, is_new INTEGER DEFAULT 0, sess INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS hits_day ON hits(day);
CREATE TABLE IF NOT EXISTS live (           -- şu an açık sekmeler: sekmeye özgü rastgele kimlik, 2 dk sonra düşer
  sid TEXT PRIMARY KEY, path TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS images (key TEXT PRIMARY KEY, name TEXT, type TEXT, size INTEGER, slot TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS audit (ts INTEGER NOT NULL, who TEXT NOT NULL, action TEXT NOT NULL, detail TEXT);
CREATE TABLE IF NOT EXISTS ratelimit (k TEXT PRIMARY KEY, n INTEGER NOT NULL, win INTEGER NOT NULL);
