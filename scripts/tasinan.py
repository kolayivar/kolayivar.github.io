"""Kategorisi değişen araçlar (27 Aralık 2026): Ev ve Mutfak ile Sağlık ve Yaşam kategorileri. Adresler değişmedi."""
EV = {"tr": ("Ev ve Mutfak", "/ev-ve-mutfak/"), "en": ("Home & Kitchen", "/en/home-and-kitchen/")}
SAG = {"tr": ("Sağlık ve Yaşam", "/saglik-ve-yasam/"), "en": ("Health & Wellness", "/en/health-and-wellness/")}
_e = "metrekare-hesaplama tarif-olcekleme bugun-ne-yesem haftalik-yemek-plani ev-isleri-cizelgesi ev-stok-skt-takibi sayac-fatura-takibi elektrik-tuketimi-hesaplama kesinti-merkezi en/square-meter-calculator en/recipe-scaler en/meal-planner en/chore-rota en/pantry-tracker en/meter-readings"
_s = "vucut-kitle-indeksi-hesaplama ideal-kilo-hesaplama vucut-yag-orani-hesaplama gunluk-kalori-ihtiyaci-hesaplama gebelik-haftasi-hesaplama yumurtlama-hesaplama kan-grubu-hesaplama uyku-saati-hesaplama ilac-saatleri en/bmi-calculator en/ideal-weight-calculator en/body-fat-calculator en/calorie-calculator en/pregnancy-due-date-calculator en/ovulation-calculator en/blood-type-calculator en/sleep-calculator en/medication-schedule"
TASI = {**{x: EV["en" if x.startswith("en/") else "tr"] for x in _e.split()}, **{x: SAG["en" if x.startswith("en/") else "tr"] for x in _s.split()}}
def uygula(pages):
    for p in pages:
        if p["slug"] in TASI: p["cat"] = TASI[p["slug"]]
    return pages
