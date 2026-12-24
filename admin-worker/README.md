# Kolayı Var yönetim paneli

Cloudflare'in ücretsiz planında çalışır: Workers (sunucu) ve D1 (veritabanı). Alan adı gerekmez.
Kod burada durur; dağıtım, tablolar ve adres GitHub Actions ile otomatik kurulur.

## Tek seferlik kurulum
1. **Cloudflare hesabı aç:** https://dash.cloudflare.com/sign-up (ücretsiz plan). E-postanı doğrula.
2. **Cloudflare anahtarı oluştur:** *My Profile → API Tokens → Create Token → Edit Cloudflare Workers* şablonu.
   İzinlere *Account → D1 → Edit* ekle. *Account Resources* altında yalnızca kendi hesabını seç; oluştur ve kopyala.
3. **Resend hesabı aç:** https://resend.com — **panele gireceğin e-posta adresiyle** kaydol. *API Keys → Create*
   (izin: *Sending access*). Alan adı doğrulamadan Resend yalnızca kayıtlı olduğun adrese gönderir; giriş kodu için bu yeterlidir.
4. **GitHub'a ekle:** depo → *Settings → Secrets and variables → Actions → New repository secret*:

   | Ad | Değer |
   |---|---|
   | `CLOUDFLARE_API_TOKEN` | 2. adımdaki anahtar |
   | `RESEND_API_KEY` | 3. adımdaki anahtar |
   | `ADMIN_EMAILS` | Resend'e kaydolduğun e-posta |

5. **Çalıştır:** depo → *Actions → Yönetim panelini dağıt → Run workflow*. Bitince özet sayfasında panel adresi yazar.

### İsteğe bağlı
- **Anında yayın:** GitHub → *Settings → Developer settings → Fine-grained tokens*; yalnızca bu depo, izin *Actions: Read and write*.
  Secret adı `GH_DISPATCH_TOKEN`. Eklenmezse panel içeriği zamanlanmış görevle yayınlanır (GitHub bunu saatlerce geciktirebilir)
  ya da *Actions → Yönetim paneli içeriğini yayınla* elle çalıştırılır.
- **Cloudflare Access ile giriş:** Variables `ACCESS_TEAM` ve `ACCESS_AUD`. Zero Trust'ın ücretsiz planı da kurulumda ödeme bilgisi ister;
  bu yüzden varsayılan yöntem değildir.
- **R2 görsel deposu:** Variable `USE_R2=1`, anahtara *Workers R2 Storage → Edit* izni. R2 kullanıma göre faturalanan bir hizmettir
  (10 GB'a kadar ücretsiz). Varsayılan olarak görseller D1'de, en çok 600 KB tutulur ve yayında siteye dosya olarak kopyalanır.

## Güvenlik
- Parola yok. 6 haneli kod 10 dakika geçerli, tek kullanımlık, istendiği tarayıcıya bağlı; 5 yanlış denemede yanar. İstekler sınırlıdır.
- Kod ve oturum anahtarı veritabanında yalnızca karma olarak durur. Oturum çerezi HttpOnly, Secure, SameSite=Strict; 12 saat sürer.
- Her yazma isteğinde köken ve özel başlık denetlenir (CSRF), sıkı CSP uygulanır, her değişiklik geçmişe yazılır.
- Panelden gelen içerik sitede bir kez daha doğrulanır (`scripts/apply_cms.py`); ham HTML ve betik kabul edilmez. Formüller `eval` olmadan hesaplanır.
- Giriş yöntemi tanımlı değilse panel kapalı kalır.

## Yayın nasıl işler?
Panel → D1 → `/api/public/site.json` (yalnızca yayımlanan içerik) → `sync-content.yml` → `scripts/apply_cms.py` → statik sayfalar.
Duyuru, öne çıkanlar ve gizlenen araçlar doğrudan da okunur (en geç 5 dakika). Panel ya da Cloudflare çalışmazsa site etkilenmez.

## Ne toplanır?
Yalnızca ziyaret sayımına ayrıca izin verenler (Google Analytics izni yetmez), yalnızca toplam sayı olarak: gün/saat, sayfa, günlük tekil, oturum süresi. IP, konum, cihaz, tarayıcı, dil ve gelinen adres yazılmaz. İki anahtar birlikte açık olmalı: `consent.js` içindeki `SAYIM_ACIK` ve panel ayarı.
IP adresi, kalıcı kimlik ve form içeriği saklanmaz. Ham kayıtlar 400 gün sonra silinir.

## Sınırlar (ücretsiz plan)
Workers: günde 100.000 istek. D1: veritabanı başına 500 MB, günde 100.000 satır yazma. Bir görüntüleme yaklaşık 5–6 satır yazımı sayılır (dizinler dahil);
günde yaklaşık 15.000 izinli görüntülemeye kadar yeterlidir. Sınır aşılırsa sayım o gün durur, site çalışmaya devam eder. Resend: günde 100 e-posta.

## Yerel test
`npx wrangler d1 migrations apply kolayivar --local && npx wrangler dev --local --test-scheduled`, ardından `python3 test/api_test.py` (dosyanın başındaki koşullarla).
