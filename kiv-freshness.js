/* kiv-freshness.js
   Canlı veri panellerinde (döviz, oyun fırsatları, vb.) "son güncelleme"
   bilgisinin yanına, veri gerçekten bayatladığında görünür bir uyarı
   eklemek için ortak yardımcı. Veri hâlâ taze görünüyormuş gibi
   sunulmaması için: fetch başarılı olsa bile tarih eskiyse kullanıcı
   bunu normal metinle karıştırmasın diye ayrı, dikkat çeken bir
   biçimde gösterilir.
   Hiçbir sayfanın mevcut davranışını bu dosya olmadan değiştirmez;
   yalnızca eklendiği sayfalarda kullanılır. */
(function (global) {
  "use strict";

  function hoursSince(isoTimestamp) {
    if (!isoTimestamp) return null;
    var t = Date.parse(isoTimestamp);
    if (isNaN(t)) return null;
    return (Date.now() - t) / 36e5;
  }

  /**
   * @param {string} isoTimestamp - verinin "updated_utc" (tam ISO 8601) alanı
   * @param {number} maxHours - bu saatten eskiyse "bayat" sayılır
   * @param {"tr"|"en"} lang
   * @returns {string} boş string (taze) veya bir uyarı <p> HTML'i (bayat/bilinmiyor)
   */
  function staleWarningHtml(isoTimestamp, maxHours, lang) {
    var hrs = hoursSince(isoTimestamp);
    var isTr = lang !== "en";
    if (hrs === null) {
      // Zaman damgası okunamadı: "güncel" demek yerine durumu belirt.
      return (
        '<p class="note kiv-stale-warn">⚠️ ' +
        (isTr
          ? "Bu verinin ne zaman güncellendiği şu anda doğrulanamıyor."
          : "We could not verify when this data was last updated.") +
        "</p>"
      );
    }
    if (hrs <= maxHours) return "";
    var roundedHrs = Math.round(hrs);
    return (
      '<p class="note kiv-stale-warn">⚠️ ' +
      (isTr
        ? "Bu veri yaklaşık " + roundedHrs + " saattir güncellenmedi; otomatik güncelleme geçici olarak aksamış olabilir. Güncel olmayabilir."
        : "This data has not refreshed for about " + roundedHrs + " hours; the automatic update may be temporarily stalled. It may be out of date.") +
      "</p>"
    );
  }

  global.kivFreshness = { staleWarningHtml: staleWarningHtml, hoursSince: hoursSince };
})(window);
