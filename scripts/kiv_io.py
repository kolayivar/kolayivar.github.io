"""Veri betikleri için ortak, küçük yardımcılar.

write_json_atomic: Dosyayı önce aynı klasörde geçici bir dosyaya yazar, sonra
os.replace ile tek adımda yerine koyar. Betik yazma sırasında çökerse ya da
runner kesilirse yarım/bozuk bir JSON dosyası depoya giremez; eski geçerli
dosya olduğu gibi kalır.
"""
import json
import os
import tempfile


def write_json_atomic(path, payload, indent=2):
    path = os.path.abspath(path)
    folder = os.path.dirname(path)
    os.makedirs(folder, exist_ok=True)
    # Önce bellekte serileştir: serileştirme hatası diske hiç dokunmaz.
    text = json.dumps(payload, ensure_ascii=False, indent=indent)
    json.loads(text)  # kendini doğrula
    fd, tmp = tempfile.mkstemp(prefix=".tmp-", suffix=".json", dir=folder)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def warn(message):
    """GitHub Actions'ta sarı uyarı olarak görünür; iş akışını kırmaz."""
    print(f"::warning::{message}")
