/* app.js — status aplikasi, penggeser, angka turunan, tab, tantangan, bagikan. */
(function () {
  "use strict";
  var F = window.Fisika;
  var RHO_MATAHARI = 1.41, G = 6.674e-11;

  // ---------- Status ----------
  var S = { k: 0.1, b: 0.3, aR: 15, P: 10, u1: 0.4, u2: 0.25, Teff: 5772, Rs: 1, rho: RHO_MATAHARI,
            kunci: false, ldAuto: true, cdpp: 80, hariAmat: 1460, data: true };
  var pendengar = [];
  // ---------- Palet grafik: gelap (bawaan) dan terang (mode proyektor) ----------
  var TEMA = {
    gelap: { latar: "#04060f", grid: "rgba(130,150,220,0.13)", teks: "#8f9bc0", kurva: "#ffb547", banding: "#8a97c4",
             penanda: "#5cc8ff", kontak: "#3ddc97", titik: "rgba(150,175,255,0.33)", bin: "#ffffff", galat: "rgba(255,255,255,0.6)",
             peringatan: "#ff6b6b", petaGaris: "rgba(255,211,138,.25)", petaLabel: "rgba(255,211,138,.75)", petaBatas: "rgba(255,107,107,.35)",
             tipLatar: "rgba(10,15,34,.92)", tipTeks: "#eef1fb" },
    terang: { latar: "#ffffff", grid: "rgba(30,45,90,0.13)", teks: "#4b5576", kurva: "#d07800", banding: "#7a86ad",
             penanda: "#0b6fae", kontak: "#167a4d", titik: "rgba(40,60,140,0.30)", bin: "#141a33", galat: "rgba(20,26,51,0.55)",
             peringatan: "#c22f2f", petaGaris: "rgba(138,79,0,.30)", petaLabel: "rgba(138,79,0,.9)", petaBatas: "rgba(194,47,47,.45)",
             tipLatar: "rgba(255,255,255,.97)", tipTeks: "#141a33" }
  };
  var temaAwal = "gelap";
  try { if (localStorage.getItem("labangkasa-tema") === "terang") temaAwal = "terang"; } catch (e) {}
  if (temaAwal === "terang") document.body.classList.add("terang");
  var App = window.App = {
    WARNA: Object.assign({}, TEMA[temaAwal]),
    S: S,
    dengar: function (fn) { pendengar.push(fn); },
    jendelaJam: function (p) {
      p = p || S;
      var s = Math.min(1, 1.35 * (1 + p.k) / p.aR);
      return Math.max(0.5, 24 * p.P / (2 * Math.PI) * Math.asin(s));
    },
    logg: function (p) {
      p = p || S;
      var rho = F.densitasBintang(p.P, p.aR) * 1000;           // kg/m^3
      var g = 4 / 3 * Math.PI * G * rho * p.Rs * 6.957e8;        // m/s^2 (Pers. 2.8 dibalik)
      return Math.log10(g * 100);                                // cgs
    },
    turunan: function () {
      var d = F.durasi(S.P, S.aR, S.k, S.b), st = F.statusTransit(S.k, S.b);
      var dalam = st === "tidak" ? 0 : 1 - F.fluks(S.b, S.k, S.u1, S.u2, 400);
      var fis = F.besaranFisis(S, 0.3), sn = F.snrDeteksi(S, S.cdpp, S.hariAmat, 0.9);
      return { status: st, kedalaman: dalam, k2: S.k * S.k, T14: d.T14 * 24, T23: d.T23 * 24,
        inkl: F.inklinasi(S.aR, S.b), rho: F.densitasBintang(S.P, S.aR), ptr: F.peluangTransit(S.aR, S.k),
        Rp: fis.RpBumi, Teq: fis.Teq, Sins: fis.S, aAU: fis.aAU, snr: sn.snr, nTr: sn.nTransit, logg: App.logg() };
    },
    atur: function (baru, diam) {
      Object.assign(S, baru);
      if (S.kunci) S.aR = F.aRdariDensitas(S.rho, S.P);
      if (S.ldAuto) { var ld = F.ldDariTeff(S.Teff, App.logg()); S.u1 = ld.u1; S.u2 = ld.u2; }
      segarkanPenggeser();
      if (!diam) siarkan();
    },
    toast: toast
  };
  function siarkan() {
    var t = App.turunan();
    tulisAngka(t);
    pendengar.forEach(function (fn) { fn(S, t); });
    jadwalHash();
  }

  // ---------- Penggeser ----------
  // Ukuran huruf label di kanvas: 12,5 px biasa, 14,5 px di mode kelas (proyektor)
  App.hurufKanvas = function () { return document.body.classList.contains("kelas") ? 14.5 : 12.5; };
  var fmt = App.fmt = function (v, des) {
    return Number(v).toLocaleString("id-ID", { minimumFractionDigits: des, maximumFractionDigits: des });
  };
  function keSlider(d, v) { return d.log ? 1000 * Math.log(v / d.min) / Math.log(d.max / d.min) : v; }
  function dariSlider(d, x) { return d.log ? d.min * Math.pow(d.max / d.min, x / 1000) : +x; }
  var elemen = {};
  App.buatPenggeser = function (d, wadah, ambil, ubah) {
    var lab = document.createElement("label");
    lab.innerHTML = '<span>' + d.label + '</span><span class="nilai"></span>' +
      '<input type="range" min="' + (d.log ? 0 : d.min) + '" max="' + (d.log ? 1000 : d.max) + '" step="' + (d.log ? 1 : d.step) + '">' +
      (d.ket ? '<small>' + d.ket + '</small>' : "");
    wadah.appendChild(lab);
    var inp = lab.querySelector("input"), nil = lab.querySelector(".nilai");
    inp.setAttribute("aria-label", lab.querySelector("span").textContent);
    inp.addEventListener("input", function () { ubah(dariSlider(d, inp.value)); });
    var e = { d: d, inp: inp, nil: nil, lab: lab, segarkan: function () {
      var v = ambil(); inp.value = keSlider(d, v);
      var isi = d.log ? inp.value / 10 : (v - d.min) / (d.max - d.min) * 100;
      inp.style.setProperty("--isi", Math.max(0, Math.min(100, isi)) + "%");
      nil.textContent = fmt(v, d.desimal) + (d.satuan || "");
    } };
    return e;
  };
  function pg(id, d) {
    var e = App.buatPenggeser(d, document.getElementById(id), function () { return S[d.id]; },
      function (v) { var o = {}; o[d.id] = v; App.atur(o); });
    elemen[d.id] = e;
  }
  pg("pg-geometri", { id: "k", label: "k = R<sub>p</sub>/R<sub>⋆</sub>", min: 0.005, max: 0.5, step: 0.001, desimal: 3, ket: "rasio radius planet terhadap bintang" });
  pg("pg-geometri", { id: "b", label: "b, parameter tumbukan", min: 0, max: 1.6, step: 0.005, desimal: 3, ket: "jarak lintasan ke pusat cakram (satuan R⋆), Pers. 2.2" });
  pg("pg-geometri", { id: "aR", label: "a/R<sub>⋆</sub>", min: 2, max: 300, log: true, desimal: 1, ket: "jarak orbit dalam radius bintang" });
  pg("pg-geometri", { id: "P", label: "P, periode", min: 0.3, max: 500, log: true, desimal: 2, satuan: " hari", ket: "waktu satu kali mengorbit" });
  pg("pg-bintang", { id: "Teff", label: "T<sub>eff</sub>, suhu efektif", min: 2600, max: 12000, step: 10, desimal: 0, satuan: " K", ket: "menentukan warna bintang dan limb darkening" });
  pg("pg-bintang", { id: "Rs", label: "R<sub>⋆</sub>, radius bintang", min: 0.1, max: 20, log: true, desimal: 2, satuan: " R☉", ket: "untuk radius planet dalam R⊕ (Pers. 2.10)" });
  pg("pg-ld", { id: "u1", label: "u<sub>1</sub>", min: 0, max: 1, step: 0.01, desimal: 2 });
  pg("pg-ld", { id: "u2", label: "u<sub>2</sub>", min: -0.3, max: 0.7, step: 0.01, desimal: 2 });
  pg("pg-rho", { id: "rho", label: "ρ<sub>⋆</sub>", min: 0.05, max: 30, log: true, desimal: 2, satuan: " g/cm³", ket: "Matahari ≈ 1,41 g/cm³" });
  pg("pg-obs", { id: "cdpp", label: "CDPP 6,5 jam", min: 5, max: 1000, log: true, desimal: 0, satuan: " ppm" });
  pg("pg-obs", { id: "hariAmat", label: "Lama pengamatan", min: 30, max: 1460, step: 10, desimal: 0, satuan: " hari", ket: "misi utama Kepler ≈ 4 tahun" });

  function segarkanPenggeser() {
    Object.keys(elemen).forEach(function (id) { elemen[id].segarkan(); });
    elemen.aR.inp.disabled = S.kunci; elemen.u1.inp.disabled = S.ldAuto; elemen.u2.inp.disabled = S.ldAuto;
    document.getElementById("pg-rho").hidden = !S.kunci;
    document.getElementById("kunci-rho").checked = S.kunci;
    document.getElementById("ld-otomatis").checked = S.ldAuto;
    document.getElementById("tampil-data").checked = S.data;
  }
  document.getElementById("kunci-rho").addEventListener("change", function (e) {
    var o = { kunci: e.target.checked }; if (o.kunci) o.rho = F.densitasBintang(S.P, S.aR); App.atur(o);
  });
  document.getElementById("ld-otomatis").addEventListener("change", function (e) { App.atur({ ldAuto: e.target.checked }); });
  document.getElementById("tampil-data").addEventListener("change", function (e) { App.atur({ data: e.target.checked }); });

  // ---------- Angka turunan ----------
  var NAMA_STATUS = { penuh: "Transit penuh", grazing: "Grazing (menyerempet)", tidak: "Tidak transit" };
  function kelasPlanet(r) {
    return r < 1.25 ? "seukuran Bumi" : r < 2 ? "super-Bumi" : r < 6 ? "seukuran Neptunus" : r < 15 ? "seukuran Jupiter" :
      r < 30 ? "lebih besar dari Jupiter" : "terlalu besar untuk planet";
  }
  App.kelasPlanet = kelasPlanet;
  function ppmAtauPersen(x) { return x >= 0.001 ? fmt(x * 100, 3) + " %" : fmt(x * 1e6, 0) + " ppm"; }
  function tulisAngka(t) {
    var el = document.getElementById("status");
    el.className = "status " + t.status; el.textContent = NAMA_STATUS[t.status];
    var lolos = t.snr >= 7.1;
    var isi = [
      ["Kedalaman (model)", ppmAtauPersen(t.kedalaman), "k² = " + ppmAtauPersen(t.k2), "sorot"],
      ["Radius planet", fmt(t.Rp, 2) + " R⊕", kelasPlanet(t.Rp) + " · " + fmt(t.Rp / 11.21, 2) + " R<sub>J</sub>"],
      ["SNR deteksi", fmt(t.snr, 1) + " σ", (lolos ? "di atas" : "di bawah") + " ambang 7,1σ · " + t.nTr + " transit", lolos ? "baik" : "buruk"],
      ["Durasi T₁₄", fmt(t.T14, 2) + " jam", "kontak I–IV"],
      ["Durasi T₂₃", t.status === "penuh" ? fmt(t.T23, 2) + " jam" : "tidak ada", "dasar kurva"],
      ["Inklinasi i", fmt(t.inkl, 2) + "°", "a = " + fmt(t.aAU, 3) + " AU"],
      ["Densitas ρ⋆", fmt(t.rho, 2) + " g/cm³", "log g = " + fmt(t.logg, 2) + " (cgs)"],
      ["Peluang transit", fmt(t.ptr * 100, 2) + " %", "Pers. 2.9"],
      ["Suhu T<sub>eq</sub>", fmt(t.Teq, 0) + " K", "A<sub>B</sub> = 0,3 (Pers. 2.11)"],
      ["Fluks S/S⊕", t.Sins >= 100 ? fmt(t.Sins, 0) : fmt(t.Sins, 2), "Bumi = 1 (Pers. 2.12)"]
    ];
    document.getElementById("angka").innerHTML = isi.map(function (x) {
      return '<div class="' + (x[3] || "") + '"><span>' + x[0] + "</span><b>" + x[1] + "</b><small>" + x[2] + "</small></div>";
    }).join("");
  }

  // ---------- Tab ----------
  var tombolTab = document.querySelectorAll("#nav-tab button[data-tab]"); // hanya tombol tab, bukan Tema/Mode kelas/Bagikan
  function bukaTab(nama) {
    if (!document.getElementById("hal-" + nama)) return; // pengaman: nama tab tidak dikenal, jangan sembunyikan semua halaman
    tombolTab.forEach(function (b) { b.classList.toggle("aktif", b.dataset.tab === nama); });
    document.querySelectorAll("section.halaman").forEach(function (s) { s.classList.toggle("tampil", s.id === "hal-" + nama); });
    window.dispatchEvent(new CustomEvent("tab", { detail: nama }));
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 20);
  }
  App.bukaTab = bukaTab;
  App.tabAktif = function () { var b = document.querySelector("#nav-tab button.aktif"); return b ? b.dataset.tab : ""; };
  tombolTab.forEach(function (b) { b.addEventListener("click", function () { bukaTab(b.dataset.tab); }); });
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-ke-tab]") : null;
    if (!a) return;
    e.preventDefault();
    bukaTab(a.dataset.keTab);
    setTimeout(function () {
      var t = a.dataset.ke ? document.getElementById(a.dataset.ke) : document.getElementById("hal-" + a.dataset.keTab);
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  });

  // ---------- Tantangan ----------
  var simpanan = {};
  try { simpanan = JSON.parse(localStorage.getItem("labtransit-tantangan") || "{}"); } catch (e) {}
  var TANTANGAN = [
    { judul: "1. Transit sedalam 1%", lencana: "Kedalaman transit · Pers. 2.1",
      soal: "Atur parameter sehingga kedalaman transit (model) 1,00% ± 0,05% dengan b di bawah 0,5. Berapa nilai k yang Anda perlukan?",
      petunjuk: "Kedalaman ≈ k². Akar dari 0,01 adalah …",
      cek: function (s, t) { return s.b < 0.5 && Math.abs(t.kedalaman - 0.01) < 0.0005; },
      jelas: "Kedalaman transit adalah fraksi cahaya bintang yang hilang saat planet menutupi cakramnya. Jika cakram sama terang di semua titik, fraksi itu sama dengan perbandingan luas: πR<sub>p</sub>²/πR⋆² = k² (Pers. 2.1), sehingga k = √0,01 = 0,1. Hasil di simulator sedikit lebih kecil, sekitar 0,09, karena limb darkening: bagian tengah cakram lebih terang dari rata-rata, sehingga planet yang melintas di dekat pusat (b kecil) menutup cahaya sedikit lebih banyak dari k².",
      sumber: "Seager &amp; Mallén-Ornelas (2003); Winn (2010); Mandel &amp; Agol (2002)." },
    { judul: "2. Kurva berbentuk V", lencana: "Transit grazing · Pers. 2.3",
      soal: "Naikkan b sampai kurva cahaya kehilangan dasarnya dan berbentuk V. Pada nilai b berapa itu mulai terjadi untuk k yang Anda pilih?",
      petunjuk: "Perhatikan label status di atas animasi. Batasnya b = 1 − k.",
      cek: function (s, t) { return t.status === "grazing"; },
      jelas: "Saat b > 1 − k, planet tidak pernah masuk seluruhnya ke cakram bintang. Kontak II dan III tidak terjadi, jadi tidak ada bagian datar, dan kedalamannya lebih kecil dari k². Bintang ganda gerhana yang grazing adalah sumber false positive yang sering muncul di katalog Kepler.",
      sumber: "Winn (2010); Coughlin dkk. (2016); Thompson dkk. (2018)." },
    { judul: "3. Dasar yang benar-benar datar", lencana: "Limb darkening",
      soal: "Matikan limb darkening otomatis, lalu buat transit penuh dengan u₁ = 0 dan u₂ = 0. Bandingkan dengan u₁ = 0,6 memakai tombol Bandingkan.",
      petunjuk: "Hilangkan centang 'Limb darkening otomatis', lalu geser kedua penggeser ke nol.",
      cek: function (s, t) { return t.status === "penuh" && s.u1 < 0.005 && Math.abs(s.u2) < 0.005; },
      jelas: "Tanpa limb darkening semua titik cakram sama terang, sehingga selama planet berada penuh di dalam cakram cahaya yang tertutup selalu sama: dasar kurva datar seperti kotak. Dengan limb darkening, cahaya tertutup paling banyak saat planet di tengah, sehingga dasarnya melengkung seperti huruf U.",
      sumber: "Winn (2010), Pers. 24; Mandel &amp; Agol (2002)." },
    { judul: "4. Bumi kedua", lencana: "Durasi dan peluang transit · Pers. 2.6, 2.9",
      soal: "Centang 'Kunci densitas bintang', atur ρ⋆ ≈ 1,41 g/cm³ (Matahari), P ≈ 365 hari, dan k ≈ 0,009. Berapa durasi transit dan peluang transitnya?",
      petunjuk: "Dengan densitas terkunci, a/R⋆ ikut naik saat P dinaikkan (hukum Kepler III).",
      cek: function (s, t) { return s.kunci && Math.abs(s.rho - 1.41) < 0.1 && Math.abs(s.P - 365) < 15 && Math.abs(s.k - 0.009) < 0.002 && s.b < 0.5; },
      jelas: "a/R⋆ ≈ 215, T₁₄ sekitar 13 jam, dan kedalaman sekitar 95 ppm (sedikit lebih dalam dari k² = 81 ppm karena limb darkening). Peluang transitnya hanya sekitar 0,47%: dari 1.000 bintang mirip Matahari yang punya 'Bumi', hanya sekitar 5 yang orbitnya cukup sejajar untuk terlihat transit (p<sub>tr</sub> ≈ R⋆/a, Pers. 2.9).",
      sumber: "Seager &amp; Mallén-Ornelas (2003) untuk a/R⋆ dari densitas; Winn (2010) untuk durasi dan peluang transit." },
    { judul: "5. Timbang bintang dari kurva cahaya", lencana: "Seager & Mallén-Ornelas · Pers. 2.7",
      soal: "Matikan kunci densitas. Dengan P dan a/R⋆ yang sedang tampil, hitung ρ⋆ dalam g/cm³ (G = 6,674×10⁻¹¹), lalu tulis jawabanmu.",
      petunjuk: "ρ⋆ = 3π(a/R⋆)³ / (G P²), dengan P dalam detik (1 hari = 86.400 s). Hasilnya kg/m³; bagi 1.000 untuk g/cm³.",
      masukan: true,
      cek: function (s, t, jawab) { return !s.kunci && jawab > 0 && Math.abs(jawab - t.rho) / t.rho < 0.05; },
      jelas: "Benar. Densitas bintang dapat diukur hanya dari bentuk kurva cahaya dan periodenya, tanpa mengetahui massa dan radius bintang secara terpisah. Jika hasilnya jauh dari densitas yang wajar untuk bintang itu, sinyalnya patut dicurigai sebagai false positive.",
      sumber: "Seager &amp; Mallén-Ornelas (2003)." },
    { judul: "6. Batas deteksi Kepler", lencana: "SNR dan ambang 7,1σ",
      soal: "Kunci ρ⋆ = 1,41 g/cm³, P ≈ 365 hari, CDPP ≈ 30 ppm, lama pengamatan 1.460 hari, b < 0,5. Cari k terkecil yang masih memberi SNR ≥ 7,1σ (SNR antara 7,1 dan 7,6). Berapa radius planetnya dalam R⊕ bila R⋆ = 1 R☉?",
      petunjuk: "Turunkan k pelan-pelan sambil memperhatikan kartu SNR deteksi.",
      cek: function (s, t) { return s.kunci && Math.abs(s.rho - 1.41) < 0.1 && Math.abs(s.P - 365) < 15 && Math.abs(s.cdpp - 30) < 3 && s.hariAmat > 1400 && s.b < 0.5 && t.snr >= 7.1 && t.snr < 7.6; },
      jelas: "k sekitar 0,0086, atau sekitar 0,94 R⊕ untuk bintang seukuran Matahari. Hanya ada 3 transit dalam 4 tahun, jadi planet seukuran Bumi berperiode setahun hanya terdeteksi di sekitar bintang yang tenang. Inilah sebabnya kandidat kecil dengan SNR rendah paling sering diperdebatkan, termasuk oleh model di Bab 4 (grey zone lebih sering pada SNR < 10).",
      sumber: "Christiansen dkk. (2012) untuk CDPP; Jenkins dkk. (2010) untuk ambang 7,1σ; Bab 4 tesis untuk grey zone." }
  ];
  var wadahT = document.getElementById("daftar-tantangan");
  TANTANGAN.forEach(function (c, i) {
    var el = document.createElement("div");
    el.className = "kartu";
    el.innerHTML = '<span class="lencana">' + c.lencana + '</span><h3>' + c.judul + ' <span class="tanda"></span></h3><p>' + c.soal + '</p>' +
      (c.masukan ? '<div class="baris"><input type="number" step="any" placeholder="ρ⋆ (g/cm³)"><button class="periksa">Periksa</button></div>' : '') +
      '<div class="baris"><button class="tbl-petunjuk" aria-expanded="false">Petunjuk</button><button class="tbl-jelas" aria-expanded="false" title="Memuat jawaban. Coba kerjakan dulu sebelum membuka.">Penjelasan</button><button class="tbl-sim">Ke simulator</button></div>' +
      '<div class="tersembunyi petunjuk">' + c.petunjuk + '</div><div class="tersembunyi penjelasan"><b>Penjelasan.</b> ' + c.jelas +
      (c.sumber ? '<div class="sumber">Sumber: ' + c.sumber + '</div>' : '') + '</div>';
    wadahT.appendChild(el);
    c.el = el;
    el.querySelector(".tbl-petunjuk").onclick = function () { this.setAttribute("aria-expanded", el.querySelector(".petunjuk").classList.toggle("buka")); };
    el.querySelector(".tbl-jelas").onclick = function () { this.setAttribute("aria-expanded", el.querySelector(".penjelasan").classList.toggle("buka")); };
    el.querySelector(".tbl-sim").onclick = function () { bukaTab("simulator"); window.scrollTo({ top: 0, behavior: "smooth" }); };
    if (c.masukan) {
      var inp = el.querySelector("input");
      el.querySelector(".periksa").onclick = function () {
        var jawab = parseFloat(String(inp.value).replace(",", "."));
        if (c.cek(S, App.turunan(), jawab)) tandai(i, true);
        else toast("Belum tepat. Jawaban benar dalam 5% dari nilai sebenarnya.");
      };
    }
    if (simpanan[i]) tandai(i, false);
  });
  function tandai(i, baru) {
    var c = TANTANGAN[i];
    if (c.el.classList.contains("berhasil")) return;
    c.el.classList.add("berhasil");
    c.el.querySelector(".tanda").textContent = "✓";
    c.el.querySelector(".penjelasan").classList.add("buka");
    simpanan[i] = 1;
    try { localStorage.setItem("labtransit-tantangan", JSON.stringify(simpanan)); } catch (e) {}
    if (baru) toast("Tantangan " + (i + 1) + " berhasil!");
  }
  App.dengar(function (s, t) { TANTANGAN.forEach(function (c, i) { if (!c.masukan && c.cek(s, t)) tandai(i, true); }); });

  // ---------- Memuat KOI ke simulator ----------
  App.muatKoi = function (e, htmlInfo) {
    if (App.hapusPembanding) App.hapusPembanding();
    var o = { k: e.k, b: e.b, aR: e.aR, P: e.P, kunci: false };
    if (e.Teff) o.Teff = e.Teff;
    if (e.Rs) o.Rs = e.Rs;
    if (e.u1 != null && e.u2 != null) { o.ldAuto = false; o.u1 = e.u1; o.u2 = e.u2; }
    App.atur(o);
    var t = App.turunan(), info = document.getElementById("info-koi");
    info.innerHTML = (htmlInfo || "") + '<p class="catatan">Model: T₁₄ = ' + fmt(t.T14, 2) + ' jam' +
      (e.dur ? ' (katalog ' + fmt(e.dur, 2) + ' jam)' : '') + '; ρ⋆ dari P dan a/R⋆ = ' + fmt(t.rho, 2) +
      ' g/cm³; R<sub>p</sub> = ' + fmt(t.Rp, 2) + ' R⊕.</p><div class="baris"><button id="tutup-info">Tutup</button></div>';
    info.classList.add("tampil");
    document.getElementById("tutup-info").onclick = function () { info.classList.remove("tampil"); };
    bukaTab("simulator");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ---------- Bagikan, mode kelas, salin parameter ----------
  var KUNCI_HASH = ["k", "b", "aR", "P", "u1", "u2", "Teff", "Rs", "cdpp"];
  var timerHash = null;
  function jadwalHash() {
    clearTimeout(timerHash);
    timerHash = setTimeout(function () {
      var h = KUNCI_HASH.map(function (k) { return k + "=" + (+S[k].toPrecision(5)); }).join("&");
      try { history.replaceState(null, "", "#" + h); } catch (e) {}
    }, 300);
  }
  function bacaHash() {
    var o = {};
    location.hash.replace(/^#/, "").split("&").forEach(function (x) {
      var p = x.split("=");
      if (KUNCI_HASH.indexOf(p[0]) >= 0 && p[1] !== "" && isFinite(+p[1])) o[p[0]] = +p[1];
    });
    if (o.u1 != null) o.ldAuto = false;
    return o;
  }
  function salin(teks, pesan) {
    function cadangan() {
      var ta = document.createElement("textarea"); ta.value = teks; document.body.appendChild(ta);
      ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(teks).catch(cadangan); else cadangan();
    toast(pesan);
  }
  App.salin = salin;
  document.getElementById("tbl-bagikan").onclick = function () {
    jadwalHash();
    setTimeout(function () { salin(location.href, "Tautan disalin. Tempel di WhatsApp atau LMS."); }, 350);
  };
  document.getElementById("tbl-salin-py").onclick = function () {
    salin("k, b, aR, P, u1, u2 = " + [S.k, S.b, S.aR, S.P, S.u1, S.u2].map(function (v) { return +v.toPrecision(5); }).join(", "),
      "Baris Python disalin. Tempel di notebook Colab.");
  };
  document.getElementById("tbl-kelas").onclick = function () {
    document.body.classList.toggle("kelas");
    document.documentElement.classList.toggle("kelas", document.body.classList.contains("kelas")); // agar ukuran rem ikut membesar
    this.setAttribute("aria-pressed", document.body.classList.contains("kelas"));
    this.textContent = document.body.classList.contains("kelas") ? "✕ Keluar mode kelas" : "⛶ Mode kelas";
    try {
      if (document.body.classList.contains("kelas") && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {});
      else if (document.fullscreenElement) document.exitFullscreen();
    } catch (e) {}
    window.dispatchEvent(new Event("resize"));
  };
  var timerToast;
  App.toast = function (t) { toast(t); };
  function toast(teks) {
    var el = document.getElementById("toast");
    el.textContent = teks; el.classList.add("tampil");
    clearTimeout(timerToast); timerToast = setTimeout(function () { el.classList.remove("tampil"); }, 2600);
  }

  // ---------- Latar bintang di pahlawan ----------
  (function () {
    var c = document.getElementById("latar-bintang"), ctx = c.getContext("2d"), bintang = [];
    function gambar() {
      var w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var gr = ctx.createRadialGradient(w * 0.82, h * 0.2, 0, w * 0.82, h * 0.2, Math.max(w, h) * 0.7);
      gr.addColorStop(0, "rgba(255,190,90,.16)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      if (!bintang.length) { var r = F.acak(7); for (var i = 0; i < 220; i++) bintang.push([r.u(), r.u(), r.u()]); }
      bintang.forEach(function (s) {
        ctx.fillStyle = "rgba(255,255,255," + (0.25 + 0.6 * s[2]) + ")";
        ctx.beginPath(); ctx.arc(s[0] * w, s[1] * h, 0.3 + 1.1 * s[2] * s[2], 0, 7); ctx.fill();
      });
    }
    window.addEventListener("resize", gambar); gambar();
  })();

  // isi warna penggeser lain (mis. kecepatan animasi)
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t.type === "range" && t.id) t.style.setProperty("--isi", ((t.value - t.min) / (t.max - t.min) * 100) + "%");
  });
  var kec = document.getElementById("kecepatan"); kec.style.setProperty("--isi", ((kec.value - kec.min) / (kec.max - kec.min) * 100) + "%");

  // ---------- Mode proyektor (tema terang) ----------
  var tblTema = document.getElementById("tbl-tema");
  function aturTema(nama) {
    document.body.classList.toggle("terang", nama === "terang");
    document.documentElement.classList.toggle("terang", nama === "terang"); // latar di bawah kaki halaman ikut terang
    Object.assign(App.WARNA, TEMA[nama]);
    tblTema.setAttribute("aria-pressed", nama === "terang");
    tblTema.textContent = nama === "terang" ? "☾ Tema gelap" : "☀ Proyektor";
    try { localStorage.setItem("labangkasa-tema", nama); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = nama === "terang" ? "#eef1f7" : "#060914";
    window.dispatchEvent(new Event("tema"));
  }
  App.aturTema = aturTema;
  tblTema.onclick = function () { aturTema(document.body.classList.contains("terang") ? "gelap" : "terang"); };
  aturTema(temaAwal);

  // ---------- Tombol saklar: status aria-pressed mengikuti kelas "aktif" ----------
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest(".saklar button") : null;
    if (!t) return;
    setTimeout(function () {
      t.parentNode.querySelectorAll("button").forEach(function (u) { u.setAttribute("aria-pressed", u.classList.contains("aktif")); });
    }, 0);
  });

  // ---------- Pintasan keyboard ----------
  var URUTAN_TAB = ["simulator", "analisis", "peta", "tantangan", "dapur", "teori"];
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    if (e.key === " " && App.tabAktif() === "simulator" && tag !== "BUTTON" && tag !== "SUMMARY" && tag !== "A") {
      e.preventDefault(); if (App.jedaJalan) App.jedaJalan(); return;
    }
    if (/^[1-6]$/.test(e.key)) { bukaTab(URUTAN_TAB[+e.key - 1]); return; }
    if (e.key === "t" || e.key === "T") { tblTema.click(); return; }
    if (e.key === "k" || e.key === "K") { document.getElementById("tbl-kelas").click(); }
  });

  // ---------- Ekspor kurva cahaya: PNG dan CSV ----------
  function namaBerkas(ext) {
    return "kurva-cahaya_k" + S.k.toFixed(4) + "_b" + S.b.toFixed(3) + "_aR" + S.aR.toFixed(2) + "_P" + S.P.toFixed(3) + "." + ext;
  }
  function unduh(url, nama) {
    var a = document.createElement("a"); a.href = url; a.download = nama;
    document.body.appendChild(a); a.click(); a.remove();
  }
  // Kutipan yang ikut ke setiap ekspor (Concept DOI: semua versi, selalu ke versi terbaru)
  App.VERSI = "2.18.1"; App.DOI = "https://doi.org/10.5281/zenodo.25200669";
  App.KUTIPAN = "Ruslanudin, M. (2026). Virtual Lab: Eksoplanet [Perangkat lunak]. Universitas Padjadjaran; Zenodo. " + App.DOI;
  document.getElementById("tbl-png").onclick = function () {
    var c = document.querySelector("#kanvas-kurva canvas"); if (!c) return;
    // salin ke kanvas baru dengan judul parameter agar gambar bisa langsung dipakai di slide
    var pad = 34 * (c.width / c.clientWidth || 1), padB = 26 * (c.width / c.clientWidth || 1), k = document.createElement("canvas");
    k.width = c.width; k.height = c.height + pad + padB;
    var x = k.getContext("2d"), skala = c.width / (c.clientWidth || c.width);
    x.fillStyle = App.WARNA.latar; x.fillRect(0, 0, k.width, k.height);
    x.drawImage(c, 0, pad);
    x.fillStyle = App.WARNA.teks; x.font = (12 * skala) + "px Inter, sans-serif"; x.textBaseline = "middle";
    x.fillText("Virtual Lab: Eksoplanet · k = " + fmt(S.k, 4) + ", b = " + fmt(S.b, 3) + ", a/R⋆ = " + fmt(S.aR, 2) + ", P = " + fmt(S.P, 3) +
      " hari, u₁ = " + fmt(S.u1, 3) + ", u₂ = " + fmt(S.u2, 3) + ", CDPP = " + fmt(S.cdpp, 0) + " ppm", 14 * skala, pad / 2);
    x.font = (10.5 * skala) + "px Inter, sans-serif"; x.globalAlpha = 0.85;
    x.fillText("Dibuat dengan Virtual Lab: Eksoplanet (Ruslanudin, 2026) · " + App.DOI, 14 * skala, pad + c.height + padB / 2); x.globalAlpha = 1;
    try { unduh(k.toDataURL("image/png"), namaBerkas("png")); toast("Gambar kurva cahaya diunduh"); }
    catch (err) { toast("Unduhan tidak didukung di peramban ini"); }
  };
  document.getElementById("tbl-csv").onclick = function () {
    var kv = App.kurvaSekarang && App.kurvaSekarang(), o = App.observasiSekarang && App.observasiSekarang(), pb = App.pembandingSekarang && App.pembandingSekarang();
    if (!kv) return;
    var baris = ["# Virtual Lab: Eksoplanet versi " + App.VERSI + " - ekspor kurva cahaya, " + new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
      "# Cara mengutip: " + App.KUTIPAN,
      "# k=" + S.k + "; b=" + S.b + "; aR=" + S.aR + "; P_hari=" + S.P + "; u1=" + S.u1 + "; u2=" + S.u2 + "; Teff_K=" + S.Teff + "; Rs_Rsun=" + S.Rs + "; CDPP_ppm=" + S.cdpp + "; hari_pengamatan=" + S.hariAmat,
      "# t_jam = waktu dari tengah transit; fluks ternormalisasi (1 = di luar transit); sigma = simpangan baku",
      "jenis,t_jam,fluks,sigma"];
    kv.t.forEach(function (t, i) { baris.push("model," + t.toFixed(5) + "," + kv.f[i].toFixed(8) + ","); });
    if (pb) pb.t.forEach(function (t, i) { baris.push("pembanding," + t.toFixed(5) + "," + pb.f[i].toFixed(8) + ","); });
    if (o) {
      o.t.forEach(function (t, i) { baris.push("observasi," + t.toFixed(5) + "," + o.f[i].toFixed(8) + "," + o.sig.toExponential(4)); });
      o.bin.t.forEach(function (t, i) { baris.push("bin," + t.toFixed(5) + "," + o.bin.f[i].toFixed(8) + "," + o.bin.s[i].toExponential(4)); });
    }
    var url = URL.createObjectURL(new Blob([baris.join("\n") + "\n"], { type: "text/csv" }));
    unduh(url, namaBerkas("csv")); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast("Data kurva cahaya diunduh (CSV)");
  };

  // ---------- Daftar isi Teori (menempel di samping) ----------
  (function () {
    var di = document.getElementById("daftar-isi"); if (!di) return;
    var judul = Array.prototype.slice.call(document.querySelectorAll(".teori h3[id]"));
    di.innerHTML = '<p class="judul-di">Daftar isi</p>' + judul.map(function (h) {
      return '<a href="#" data-ke-tab="teori" data-ke="' + h.id + '">' + h.textContent.replace(/^Pengantar: /, "Pengantar: ") + "</a>";
    }).join("");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (ent) {
      ent.forEach(function (en) {
        if (!en.isIntersecting) return;
        di.querySelectorAll("a").forEach(function (a) { a.classList.toggle("aktif", a.dataset.ke === en.target.id); });
      });
    }, { rootMargin: "-80px 0px -70% 0px" });
    judul.forEach(function (h) { io.observe(h); });
  })();

  // ---------- Persamaan KaTeX di tab Teori ----------
  var sudahTeX = false;
  window.addEventListener("tab", function (e) {
    if (e.detail !== "teori" || sudahTeX || !window.katex) return;
    document.querySelectorAll(".rumus[data-tex]").forEach(function (r) {
      try { katex.render(r.dataset.tex, r, { displayMode: true, throwOnError: false }); } catch (err) { r.textContent = r.dataset.tex; }
    });
    document.querySelectorAll(".tx[data-tex]").forEach(function (r) {
      try { katex.render(r.dataset.tex, r, { displayMode: false, throwOnError: false }); } catch (err) { r.textContent = r.dataset.tex; }
    });
    sudahTeX = true;
    tandaiLuapan();
  });
  // Persamaan yang lebih lebar dari layar (HP kecil) dapat digeser; beri fokus keyboard agar bisa digulir tanpa tetikus.
  function tandaiLuapan() {
    document.querySelectorAll(".rumus").forEach(function (r) {
      if (r.scrollWidth > r.clientWidth + 1) r.tabIndex = 0; else r.removeAttribute("tabindex");
    });
  }
  window.addEventListener("resize", function () { if (sudahTeX) tandaiLuapan(); });

  // ---------- Mulai ----------
  App.atur(bacaHash(), true);
  window.addEventListener("load", function () { siarkan(); });
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    try { navigator.serviceWorker.register("sw.js").catch(function () {}); } catch (e) {}
  }
})();
