# Kolayı Var yönetim paneli — tek seferlik kurulum

Panel Cloudflare'in **ücretsiz** planında çalışır (Workers, D1, R2 ve Zero Trust/Access). Kredi kartı gerekmez.
Kurulumdan sonra güncellemeler GitHub Actions ile otomatik dağıtılır; günlük bakım gerekmez.

## Ücretsiz katman sınırları (Aralık 2026)
| Hizmet | Ücretsiz sınır | Bu sitede kullanım |
|---|---|---|
| Workers | Günde 100.000 istek, istek başına 10 ms CPU | Her sayfa görüntüleme 1 istek + açık sekme başına dakikada 1 nabız |
| D1 | 10 veritabanı, toplam 5 GB; günlük satır okuma/yazma sınırı (1 Eylül 2026'dan beri aşılırsa sorgular gün sonuna kadar hata verir) | Ziyaret başına 1–2 satır yazma |
| R2 | 10 GB depolama | Yüklenen görseller (en çok 2 MB) |
| Zero Trust (Access) | 50 kullanıcıya kadar ücretsiz | Yalnızca yönetici(ler) |

Günlük ~20.000 sayfa görüntülemeye kadar ücretsiz sınırlar yeterlidir. Sınır aşılırsa yalnızca sayım o gün durur;
site etkilenmez (sayaç hataları ziyaretçiye yansımaz). Cloudflare kesintisinde panel ve sayım geçici olarak çalışmaz,
site çalışmaya devam eder.

## Senin yapacağın tek seferlik adımlar (yaklaşık 15 dakika)
1. **Cloudflare hesabı aç** (ücretsiz): https://dash.cloudflare.com/sign-up
2. **Hesap kimliğini kopyala**: Cloudflare panelinde sağ kenardaki *Account ID*.
3. **API anahtarı oluştur**: *My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"* şablonu;
   izinlere ayrıca *Account → D1 → Edit* ve *Account → Workers R2 Storage → Edit* ekle. Anahtarı kimseyle paylaşma.
4. **GitHub'a ekle** (depo → Settings → Secrets and variables → Actions):
   - Secrets: `CLOUDFLARE_API_TOKEN` (3. adım), `CLOUDFLARE_ACCOUNT_ID` (2. adım)
   - Variables: `ADMIN_EMAILS` = kendi e-postan
5. **Access'i aç**: Cloudflare → *Zero Trust* (ilk girişte ekip adı seç, ör. `kolayivar`; ücretsiz planı seç) →
   *Access → Applications → Add → Self-hosted*: alan adı `kolayivar-admin.<hesabın>.workers.dev`, yol `admin`;
   politika: *Allow – Emails – kendi e-postan*; giriş yöntemi: *One-time PIN* (e-postana kod gelir).
   Uygulama sayfasındaki **Application Audience (AUD) Tag** değerini kopyala.
6. GitHub Variables'a ekle: `ACCESS_TEAM` = ekip adı (5. adım), `ACCESS_AUD` = AUD değeri.
7. GitHub → *Actions → "Yönetim panelini dağıt" → Run workflow*. İş akışı veritabanını ve depoyu kurar, şemayı uygular,
   Worker'ı dağıtır ve panel adresini siteye (data/admin-config.json) otomatik yazar.

Panel adresi: `https://kolayivar-admin.<hesabın>.workers.dev/admin` — giriş e-posta koduyla yapılır.
Parola yoktur ve hiçbir gizli bilgi depoya ya da siteye yazılmaz (anahtarlar yalnızca GitHub Secrets'tadır).

## Ne toplanır, ne toplanmaz
- Yalnızca çerez bildiriminde **analitik izni veren** ziyaretçiler sayılır.
- Saklananlar: zaman, sayfa yolu, yönlendiren sitenin alan adı ve kaynak türü, Cloudflare'in yaklaşık ülke/şehir bilgisi, cihaz türü, tarayıcı ailesi, dil, yeni/geri dönen işareti.
- Saklanmayanlar: IP adresi, çerez kimliği, kalıcı ziyaretçi kimliği, tam tarayıcı imzası, form içerikleri.
- Canlı sayım için sekmeye özgü rastgele kimlik kullanılır ve 1 saat içinde silinir. Ham kayıtlar 400 gün sonra otomatik silinir.
