-- Yetkiler, giriş kayıtları, sürüm geçmişi, arama başlıkları, hata ve performans kayıtları. Yalnızca ekleme yapar; var olan veri değişmez.
CREATE TABLE IF NOT EXISTS users (email TEXT PRIMARY KEY, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, added INTEGER NOT NULL, by_who TEXT);
CREATE TABLE IF NOT EXISTS logins (ts INTEGER NOT NULL, email TEXT, ok INTEGER NOT NULL, why TEXT, place TEXT, ua TEXT);
CREATE INDEX IF NOT EXISTS logins_ts ON logins(ts);
CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, who TEXT NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, label TEXT, data TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS revisions_ref ON revisions(kind, ref, id);
CREATE TABLE IF NOT EXISTS seo (path TEXT PRIMARY KEY, title TEXT, descr TEXT, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS errors (ts INTEGER NOT NULL, kind TEXT NOT NULL, path TEXT, msg TEXT);
CREATE INDEX IF NOT EXISTS errors_ts ON errors(ts);
CREATE TABLE IF NOT EXISTS vitals (ts INTEGER NOT NULL, path TEXT NOT NULL, device TEXT, lcp INTEGER, inp INTEGER, cls REAL, ttfb INTEGER);
CREATE INDEX IF NOT EXISTS vitals_ts ON vitals(ts);
ALTER TABLE sources ADD COLUMN b_state TEXT;
ALTER TABLE sources ADD COLUMN last_err TEXT;
ALTER TABLE sources ADD COLUMN err_ts INTEGER;
