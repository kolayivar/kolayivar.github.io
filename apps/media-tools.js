/* Kamera ve Mikrofon Testi + Ses Kesme — sayfa hangi araçsa onu çalıştırır. Her şey cihazda. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  function errText(e) {
    var n = e && e.name;
    if (n === "NotAllowedError") return EN ? "Permission was denied. Allow camera/microphone access in the address bar and try again." : "İzin verilmedi. Adres çubuğundan kamera/mikrofon iznini açıp tekrar dene.";
    if (n === "NotFoundError") return EN ? "No camera or microphone was found." : "Kamera ya da mikrofon bulunamadı.";
    if (n === "NotReadableError") return EN ? "The device is being used by another app. Close it and try again." : "Cihaz başka bir uygulama tarafından kullanılıyor. Onu kapatıp tekrar dene.";
    return EN ? "The device could not be started." : "Cihaz başlatılamadı.";
  }
  /* ---------- Kamera ve mikrofon ---------- */
  if ($("#cm-cam")) {
    var stream = null, raf = 0, ac = null;
    function stop() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; cancelAnimationFrame(raf); if (ac) ac.close(); ac = null; $("#cm-video").srcObject = null; $("#cm-meter").value = 0; $("#cm-stop").disabled = true; }
    async function devices() {
      var d = await navigator.mediaDevices.enumerateDevices();
      var opt = function (k) { return d.filter(function (x) { return x.kind === k; }).map(function (x, i) { return '<option value="' + x.deviceId + '">' + K.esc(x.label || (k === "videoinput" ? "Kamera " : "Mikrofon ") + (i + 1)) + "</option>"; }).join(""); };
      $("#cm-vsel").innerHTML = opt("videoinput"); $("#cm-asel").innerHTML = opt("audioinput");
    }
    async function start(video, audio) {
      stop(); $("#cm-msg").textContent = "";
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { $("#cm-msg").textContent = EN ? "This browser does not support camera access." : "Bu tarayıcı kamera erişimini desteklemiyor."; return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: video ? { deviceId: $("#cm-vsel").value || undefined } : false, audio: audio ? { deviceId: $("#cm-asel").value || undefined } : false });
        $("#cm-stop").disabled = false; await devices();
        var vt = stream.getVideoTracks()[0];
        if (vt) { $("#cm-video").srcObject = stream; var s = vt.getSettings(); $("#cm-vinfo").textContent = (s.width || "?") + "×" + (s.height || "?") + (s.frameRate ? " · " + Math.round(s.frameRate) + " fps" : ""); }
        if (stream.getAudioTracks()[0]) {
          ac = new (window.AudioContext || window.webkitAudioContext)(); var an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
          var buf = new Float32Array(an.fftSize), peak = 0;
          (function loop() { an.getFloatTimeDomainData(buf); var rms = Math.sqrt(buf.reduce(function (a, v) { return a + v * v; }, 0) / buf.length), lvl = Math.min(1, rms * 4); peak = Math.max(peak * .97, lvl);
            $("#cm-meter").value = lvl; $("#cm-ainfo").textContent = lvl > .02 ? (EN ? "Sound detected ✓" : "Ses algılanıyor ✓") : (EN ? "Speak or tap near the microphone" : "Konuş ya da mikrofona yakın bir yere dokun"); raf = requestAnimationFrame(loop); })();
        }
      } catch (e) { $("#cm-msg").textContent = errText(e); }
    }
    $("#cm-cam").addEventListener("click", function () { start(true, false); });
    $("#cm-mic").addEventListener("click", function () { start(false, true); });
    $("#cm-both").addEventListener("click", function () { start(true, true); });
    $("#cm-stop").addEventListener("click", stop);
    $("#cm-snap").addEventListener("click", function () {
      var v = $("#cm-video"); if (!v.videoWidth) return; var c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
      c.toBlob(function (b) { K.saveBlob(b, "kamera-testi.jpg"); }, "image/jpeg", .9);
    });
    var rec = null, chunks = [];
    $("#cm-rec").addEventListener("click", function () {
      if (!stream || !stream.getAudioTracks()[0] || !window.MediaRecorder) { $("#cm-msg").textContent = EN ? "Start the microphone first." : "Önce mikrofonu başlat."; return; }
      if (rec && rec.state === "recording") { rec.stop(); return; }
      chunks = []; rec = new MediaRecorder(new MediaStream(stream.getAudioTracks())); rec.ondataavailable = function (e) { chunks.push(e.data); };
      rec.onstop = function () { $("#cm-play").src = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })); $("#cm-play").hidden = false; $("#cm-rec").textContent = EN ? "Record 5 s" : "5 sn kaydet"; };
      rec.start(); $("#cm-rec").textContent = EN ? "Recording… (tap to stop)" : "Kaydediliyor… (durdurmak için dokun)"; setTimeout(function () { if (rec.state === "recording") rec.stop(); }, 5000);
    });
    window.addEventListener("pagehide", stop);
  }
  /* ---------- Ses kesme: WebAudio ile çözüp seçilen aralığı WAV olarak verir ---------- */
  if ($("#at-file")) {
    var abuf = null;
    function wav(b, s, e) {
      var sr = b.sampleRate, ch = b.numberOfChannels, a = Math.floor(s * sr), z = Math.floor(e * sr), n = z - a, fade = $("#at-fade").checked ? Math.min(Math.floor(sr * .5), Math.floor(n / 4)) : 0;
      var out = new DataView(new ArrayBuffer(44 + n * ch * 2)), w = function (o, t) { for (var i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
      w(0, "RIFF"); out.setUint32(4, 36 + n * ch * 2, true); w(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
      out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, n * ch * 2, true);
      var data = []; for (var c = 0; c < ch; c++) data.push(b.getChannelData(c));
      for (var i = 0, o = 44; i < n; i++) { var g = fade ? Math.min(1, i / fade, (n - i) / fade) : 1; for (c = 0; c < ch; c++) { var v = Math.max(-1, Math.min(1, data[c][a + i] * g)); out.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; } }
      return new Blob([out], { type: "audio/wav" });
    }
    function fmt(t) { var m = Math.floor(t / 60), s = (t % 60).toFixed(1); return m + ":" + (s < 10 ? "0" : "") + s; }
    function sync() { var s = +$("#at-s").value, e = +$("#at-e").value; if (e <= s) { e = Math.min(abuf.duration, s + .1); $("#at-e").value = e; } $("#at-range").textContent = fmt(s) + " – " + fmt(e) + " (" + (e - s).toFixed(1) + (EN ? " s)" : " sn)"); drawWave(); }
    function drawWave() {
      var c = $("#at-wave"), x = c.getContext("2d"), d = abuf.getChannelData(0), W = c.width = c.clientWidth * (window.devicePixelRatio || 1), H = c.height = 120 * (window.devicePixelRatio || 1), step = Math.ceil(d.length / W);
      x.fillStyle = "#EEF0EC"; x.fillRect(0, 0, W, H);
      var s = +$("#at-s").value / abuf.duration * W, e = +$("#at-e").value / abuf.duration * W; x.fillStyle = "rgba(210,35,42,.12)"; x.fillRect(s, 0, e - s, H);
      x.fillStyle = "#1B2430";
      for (var i = 0; i < W; i++) { var mn = 1, mx = -1; for (var j = 0; j < step; j++) { var v = d[i * step + j] || 0; if (v < mn) mn = v; if (v > mx) mx = v; } x.fillRect(i, (1 + mn) * H / 2, 1, Math.max(1, (mx - mn) * H / 2)); }
    }
    $("#at-file").addEventListener("change", async function () {
      var f = this.files[0]; if (!f) return; $("#at-msg").textContent = EN ? "Decoding…" : "Çözümleniyor…";
      try {
        var ac2 = new (window.AudioContext || window.webkitAudioContext)(); abuf = await ac2.decodeAudioData(await f.arrayBuffer()); ac2.close();
        ["#at-s", "#at-e"].forEach(function (q) { $(q).max = abuf.duration.toFixed(1); }); $("#at-s").value = 0; $("#at-e").value = abuf.duration.toFixed(1);
        $("#at-tools").hidden = false; $("#at-msg").textContent = (EN ? "Length: " : "Süre: ") + fmt(abuf.duration); sync();
      } catch (e) { $("#at-msg").textContent = EN ? "This file could not be decoded. Try MP3, M4A, WAV or OGG audio." : "Bu dosya çözülemedi. MP3, M4A, WAV veya OGG ses dosyası dene."; }
    });
    $("#at-s").addEventListener("input", sync); $("#at-e").addEventListener("input", sync);
    $("#at-preview").addEventListener("click", function () { var b = wav(abuf, +$("#at-s").value, +$("#at-e").value); $("#at-audio").src = URL.createObjectURL(b); $("#at-audio").hidden = false; $("#at-audio").play(); });
    $("#at-dl").addEventListener("click", function () { var b = wav(abuf, +$("#at-s").value, +$("#at-e").value); K.saveBlob(b, "kesilmis-ses-kolayivar.wav"); $("#at-msg").textContent = "WAV · " + K.fmtBytes(b.size); });
  }
})();
