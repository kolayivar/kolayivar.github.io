-- Oturumun hangi geçiş anahtarıyla açıldığı: cihaz kaldırılınca o cihazın açık oturumları da kapanır. Eski oturumlarda boştur.
ALTER TABLE sessions ADD COLUMN pk TEXT;
CREATE INDEX IF NOT EXISTS sessions_pk ON sessions (pk);
