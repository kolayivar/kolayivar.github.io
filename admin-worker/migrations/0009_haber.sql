-- Gündem yedeği: GDELT haber listesinden seçilen son başlıklar tek satırda durur (yalnızca başlık, adres, yayıncı, saat).
CREATE TABLE IF NOT EXISTS haber (k TEXT PRIMARY KEY, ts INTEGER NOT NULL, veri TEXT NOT NULL);
