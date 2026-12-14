/* pasang.js — ajakan memasang aplikasi (PWA) saat pertama dibuka di HP.
   Android/Chrome: memakai event beforeinstallprompt (dialog pasang bawaan peramban).
   iPhone/iPad (Safari): tidak ada event pasang, jadi ditampilkan langkah "Tambah ke Layar Utama".
   Tidak tampil bila sudah terpasang, bukan di HP/tablet, atau ditutup dalam 7 hari terakhir. */
(function () {
  "use strict";
  var KUNCI = "vlab-pasang-tutup", JEDA_HARI = 7;
  var ua = navigator.userAgent || "";
  var iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var safariIOS = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  var android = /Android/.test(ua);
  var chromium = /Chrome|Chromium|SamsungBrowser|EdgA/.test(ua);
  var terpasang = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  var hp = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 900;
  var ajakan = null, sudahTampil = false;

  function baruDitutup() {
    try { var t = +localStorage.getItem(KUNCI); return t && (Date.now() - t) < JEDA_HARI * 864e5; } catch (e) { return false; }
  }
  var uji = /[?&]uji-pasang=(\w+)/.exec(location.search);   // untuk uji: ?uji-pasang=ios|manual|android
  if (!uji && (terpasang || !hp || baruDitutup())) return;

  var IKON_BAGIKAN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  var IKON_TAMBAH = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  var IKON_MENU = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>';

  function tampil(mode) {
    if (sudahTampil) return; sudahTampil = true;
    var langkah = "";
    if (mode === "ios") langkah = '<ol class="pasang-langkah"><li><span class="pasang-ikon">' + IKON_BAGIKAN + '</span><span>Ketuk tombol <b>Bagikan</b> di bilah Safari</span></li><li><span class="pasang-ikon">' + IKON_TAMBAH + '</span><span>Pilih <b>Tambah ke Layar Utama</b>, lalu <b>Tambah</b></span></li></ol>';
    if (mode === "manual") langkah = '<ol class="pasang-langkah"><li><span class="pasang-ikon">' + IKON_MENU + '</span><span>Buka menu peramban (⋮ atau ☰)</span></li><li><span class="pasang-ikon">' + IKON_TAMBAH + '</span><span>Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b></span></li></ol>';
    var el = document.createElement("div");
    el.className = "pasang-latar";
    el.innerHTML =
      '<div class="pasang-lembar" role="dialog" aria-modal="true" aria-labelledby="pasang-judul" aria-describedby="pasang-isi">' +
        '<div class="pasang-pegangan" aria-hidden="true"></div>' +
        '<div class="pasang-kepala"><img src="ikon/ikon-192.png" alt="" width="60" height="60">' +
          '<div><p class="pasang-pra">Virtual Lab</p><h2 id="pasang-judul">Pasang Eksoplanet di HP Anda</h2><p class="pasang-meta">Gratis · tanpa toko aplikasi · ± 6 MB</p></div></div>' +
        '<ul class="pasang-manfaat" id="pasang-isi">' +
          '<li><b>Layar penuh</b><span>Terbuka seperti aplikasi, tanpa bilah alamat peramban.</span></li>' +
          '<li><b>Tetap jalan tanpa internet</b><span>Cocok untuk kelas dengan sinyal lemah (Dapur Python tetap butuh internet).</span></li>' +
          '<li><b>Satu ketukan dari layar utama</b><span>Ikon Eksoplanet langsung ada di samping aplikasi lain.</span></li>' +
        '</ul>' + langkah +
        '<div class="pasang-tombol">' +
          (mode === "android" ? '<button class="utama" id="pasang-ya">Pasang sekarang</button>' : '<button class="utama" id="pasang-ya">Mengerti</button>') +
          '<button id="pasang-nanti">Nanti saja</button></div>' +
      '</div>';
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("buka"); });
    var tblYa = el.querySelector("#pasang-ya"), tblNanti = el.querySelector("#pasang-nanti");
    var fokusAsal = document.activeElement; setTimeout(function () { tblYa.focus({ focusVisible: false }); }, 350);
    function tutup(simpan) {
      if (simpan) try { localStorage.setItem(KUNCI, String(Date.now())); } catch (e) {}
      el.classList.remove("buka"); setTimeout(function () { el.remove(); if (fokusAsal && fokusAsal.focus) fokusAsal.focus(); }, 300);
      document.removeEventListener("keydown", tombolEsc);
    }
    function tombolEsc(e) { if (e.key === "Escape") tutup(true); }
    document.addEventListener("keydown", tombolEsc);
    el.addEventListener("click", function (e) { if (e.target === el) tutup(true); });
    tblNanti.onclick = function () { tutup(true); };
    tblYa.onclick = function () {
      if (mode !== "android" || !ajakan) { tutup(true); return; }
      ajakan.prompt();
      ajakan.userChoice.then(function (h) { ajakan = null; tutup(h.outcome !== "accepted"); });
    };
  }

  // Android + peramban berbasis Chromium: tunggu peramban menyatakan aplikasi bisa dipasang
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); ajakan = e;
    setTimeout(function () { tampil("android"); }, 2500);
  });
  window.addEventListener("appinstalled", function () {
    try { localStorage.setItem(KUNCI, String(Date.now() + 3650 * 864e5)); } catch (e) {}
    if (window.App && App.toast) App.toast("Terpasang. Buka Eksoplanet dari layar utama HP Anda.");
  });
  // iPhone/iPad Safari: tampilkan langkah manual
  if (uji) {} else if (safariIOS) setTimeout(function () { tampil("ios"); }, 3000);
  // Peramban HP lain yang tidak mendukung event pasang (mis. Firefox Android)
  else if (android && !chromium) setTimeout(function () { tampil("manual"); }, 3000);
  // Chrome Android tanpa event: biasanya sudah terpasang atau belum memenuhi syarat, jadi tidak ditampilkan.

  if (uji) setTimeout(function () { tampil(uji[1]); }, 300);
})();
