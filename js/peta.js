/* peta.js — Peta KOI & ML: sebaran 9.564 KOI, skor 4 model dan SHAP (Bab 4 tesis). */
(function () {
  "use strict";
  var App = window.App, fmt = App.fmt;
  var el = function (id) { return document.getElementById(id); };
  var D = null, terlihat = { C: true, F: true, "A+": true, "A-": true, grey: true, "V1/V3": true };
  var pilih = -1, sorot = -1, layar = null, kanvas, ctx, uk = { w: 600, h: 400 };
  // Warna kelas: palet Okabe–Ito yang aman bagi buta warna (Wong, 2011, Nature Methods 8, 441), ditambah bentuk penanda
  // berbeda untuk tiap kelompok kandidat, sehingga kelas tetap terbaca tanpa mengandalkan warna saja (WCAG 1.4.1).
  var KELAS = [
    ["C", "CONFIRMED"], ["F", "FALSE POSITIVE"],
    ["A+", "Kandidat: 4 model sepakat planet"], ["A-", "Kandidat: 4 model sepakat bukan planet"],
    ["grey", "Kandidat grey zone (2 lawan 2)"], ["V1/V3", "Kandidat 3 lawan 1"]
  ];
  var PALET = {
    gelap: { C: "#56b4e9", F: "#d55e00", "A+": "#009e73", "A-": "#e69f00", grey: "#cc79a7", "V1/V3": "#c0c0c0",
             positif: "#56b4e9", negatif: "#d55e00", RF: "#56b4e9", XGB: "#cc79a7", LR: "#e69f00", SVM: "#009e73", garisTepi: "rgba(255,255,255,.6)" },
    terang: { C: "#0072b2", F: "#d55e00", "A+": "#009e73", "A-": "#e69f00", grey: "#a8508a", "V1/V3": "#a8a8a8",
              positif: "#0072b2", negatif: "#d55e00", RF: "#0072b2", XGB: "#a8508a", LR: "#e69f00", SVM: "#009e73", garisTepi: "#1d2340" }
  };
  var BENTUK = { C: "bulat", F: "bulat", "A+": "segitiga-atas", "A-": "segitiga-bawah", grey: "belah-ketupat", "V1/V3": "persegi" };
  function tema() { return document.body.classList.contains("terang") ? "terang" : "gelap"; }
  function W(k) { return PALET[tema()][k]; }
  // Ikon SVG penanda untuk legenda dan lencana (bentuk sama dengan titik di peta, diperbesar)
  function ikon(k, uk) {
    var c = W(k), tepi = PALET[tema()].garisTepi, b = BENTUK[k], g;
    var garis = tema() === "terang" && b !== "bulat" && b !== "belah-ketupat" ? ' stroke="rgba(20,25,45,.55)" stroke-width=".7"' : '';
    if (b === "bulat") g = '<circle r="3.6" fill="' + c + '"/>';
    else if (b === "segitiga-atas") g = '<polygon points="0,-5 4.7,3.6 -4.7,3.6" fill="' + c + '"' + garis + '/>';
    else if (b === "segitiga-bawah") g = '<polygon points="0,5 4.7,-3.6 -4.7,-3.6" fill="' + c + '"' + garis + '/>';
    else if (b === "belah-ketupat") g = '<polygon points="0,-5.4 5.4,0 0,5.4 -5.4,0" fill="' + c + '" stroke="' + tepi + '" stroke-width="1.1"/>';
    else g = '<rect x="-3.4" y="-3.4" width="6.8" height="6.8" fill="' + c + '"' + garis + '/>';
    return '<svg class="penanda" width="' + (uk || 12) + '" height="' + (uk || 12) + '" viewBox="-6 -6 12 12" aria-hidden="true" focusable="false">' + g + '</svg>';
  }
  // Menggambar satu titik di kanvas dengan bentuk kelasnya
  function penanda(k, x, y, tepi) {
    var b = BENTUK[k];
    ctx.beginPath();
    if (b === "bulat") ctx.arc(x, y, 1.7, 0, 7);
    else if (b === "segitiga-atas") { ctx.moveTo(x, y - 3.2); ctx.lineTo(x + 3, y + 2.3); ctx.lineTo(x - 3, y + 2.3); ctx.closePath(); }
    else if (b === "segitiga-bawah") { ctx.moveTo(x, y + 3.2); ctx.lineTo(x + 3, y - 2.3); ctx.lineTo(x - 3, y - 2.3); ctx.closePath(); }
    else if (b === "belah-ketupat") { ctx.moveTo(x, y - 3.6); ctx.lineTo(x + 3.6, y); ctx.lineTo(x, y + 3.6); ctx.lineTo(x - 3.6, y); ctx.closePath(); }
    else ctx.rect(x - 2.1, y - 2.1, 4.2, 4.2);
    ctx.fill();
    if (tepi) ctx.stroke();
  }
  var NAMA_FITUR = { koi_period: "Periode", koi_depth: "Kedalaman", koi_duration: "Durasi", koi_prad: "Radius planet",
    koi_model_snr: "SNR", koi_impact: "Parameter tumbukan b", koi_teq: "Suhu setimbang", koi_steff: "T<sub>eff</sub> bintang",
    koi_srad: "Radius bintang", koi_slogg: "log g bintang" };
  var SATUAN_FITUR = { koi_period: " hari", koi_depth: " ppm", koi_duration: " jam", koi_prad: " R⊕", koi_teq: " K", koi_steff: " K", koi_srad: " R☉" };
  var KET_KELOMPOK = { "A+": "Keempat model (RF, XGBoost, LR, SVM) memberi skor ≥ 0,5: sepakat menyebutnya mirip planet.",
    "A-": "Keempat model memberi skor < 0,5: sepakat menyebutnya mirip false positive.",
    grey: "Dua model menyebut planet, dua model menolak. Pada Bab 4, 88% kasus seperti ini berpola LR + SVM = planet, RF + XGBoost = bukan planet.",
    "V1/V3": "Tiga model sepakat, satu berbeda." };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function kelas(i) { var d = D.disp[i]; return d === "K" ? D.kand.kelompok[D.ik[i]] : d; }

  // ---------- Memuat data (malas) ----------
  var dimuat = false;
  function muatData(lalu) {
    if (D) { lalu && lalu(); return; }
    if (dimuat) return; dimuat = true;
    var s = document.createElement("script"); s.src = "js/data_koi.js";
    s.onload = function () { D = window.DATA_KOI; siapkan(); lalu && lalu(); };
    s.onerror = function () { el("memuat-peta").textContent = "Data KOI gagal dimuat."; };
    document.head.appendChild(s);
  }

  function siapkan() {
    el("memuat-peta").remove();
    kanvas = document.createElement("canvas"); kanvas.style.borderRadius = "12px"; kanvas.style.cursor = "crosshair";
    el("kanvas-peta").appendChild(kanvas); ctx = kanvas.getContext("2d");
    el("sumber-peta").textContent = "Sumber: " + D.meta.sumber + ". Titik dengan R_p > 100 R⊕ digambar di tepi atas. Warna memakai palet Okabe–Ito yang aman bagi buta warna (Wong, 2011), dan tiap kelompok kandidat punya bentuk penanda sendiri.";
    legenda();
    kanvas.addEventListener("mousemove", function (e) { var i = terdekat(e); if (i !== sorot) { sorot = i; gambar(); } });
    kanvas.addEventListener("mouseleave", function () { sorot = -1; gambar(); });
    kanvas.addEventListener("click", function (e) { var i = terdekat(e, 14); if (i >= 0) pilihKoi(i); });
    ukur(); gambar();
    window.addEventListener("tema", function () { legenda(); gambar(); if (pilih >= 0) pilihKoi(pilih); });
  }
  function legenda() {
    el("legenda-peta").innerHTML = KELAS.map(function (k) {
      return '<button data-k="' + k[0] + '" aria-pressed="' + terlihat[k[0]] + '"' + (terlihat[k[0]] ? '' : ' class="mati"') + '>' + ikon(k[0]) + k[1] + ' <span class="mono redup">' + hitung(k[0]) + '</span></button>';
    }).join("");
    el("legenda-peta").querySelectorAll("button").forEach(function (b) {
      b.onclick = function () {
        terlihat[b.dataset.k] = !terlihat[b.dataset.k];
        b.classList.toggle("mati", !terlihat[b.dataset.k]); b.setAttribute("aria-pressed", terlihat[b.dataset.k]); gambar();
      };
    });
  }
  function hitung(k) { var n = 0; for (var i = 0; i < D.nama.length; i++) if (kelas(i) === k) n++; return n.toLocaleString("id-ID"); }

  // ---------- Gambar ----------
  var P0 = 0.2, P1 = 2000, R0 = 0.3, R1 = 100, kiri = 54, bawah = 40, atas = 12, kanan = 14;
  function ukur() {
    var w = Math.max(280, el("kanvas-peta").clientWidth || 600), h = Math.round(Math.min(w * 0.66, 620));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    kanvas.width = w * dpr; kanvas.height = h * dpr; kanvas.style.width = w + "px"; kanvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); uk = { w: w, h: h };
  }
  function X(P) { return kiri + Math.log(P / P0) / Math.log(P1 / P0) * (uk.w - kiri - kanan); }
  function Y(R) { return atas + (1 - Math.log(Math.min(R, R1) / R0) / Math.log(R1 / R0)) * (uk.h - atas - bawah); }
  function gambar() {
    if (!ctx) return;
    var w = uk.w, h = uk.h;
    var T = App.WARNA; ctx.fillStyle = T.latar; ctx.fillRect(0, 0, w, h);
    ctx.font = App.hurufKanvas() + "px Inter, sans-serif"; ctx.lineWidth = 1;
    [0.3, 1, 3, 10, 30, 100, 300, 1000].forEach(function (P) {
      ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(X(P), atas); ctx.lineTo(X(P), h - bawah); ctx.stroke();
      ctx.fillStyle = T.teks; ctx.textAlign = "center"; ctx.fillText(P.toLocaleString("id-ID"), X(P), h - bawah + 16);
    });
    ctx.fillText("periode orbit (hari, skala log)", (kiri + w - kanan) / 2, h - 6);
    [[1, "Bumi"], [3.9, "Neptunus"], [11.2, "Jupiter"], [30, "± batas planet"]].forEach(function (r) {
      ctx.strokeStyle = r[0] === 30 ? T.petaBatas : T.petaGaris; ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(kiri, Y(r[0])); ctx.lineTo(w - kanan, Y(r[0])); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = T.petaLabel; ctx.textAlign = "right"; ctx.fillText(r[1], w - kanan - 4, Y(r[0]) - 4);
    });
    [0.3, 1, 3, 10, 30, 100].forEach(function (R) { ctx.fillStyle = T.teks; ctx.textAlign = "right"; ctx.fillText(R.toLocaleString("id-ID"), kiri - 6, Y(R) + 4); });
    ctx.save(); ctx.translate(14, (atas + h - bawah) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.fillText("radius planet (R⊕, skala log)", 0, 0); ctx.restore();
    layar = new Float32Array(D.nama.length * 2).fill(-1e4);
    var terang = tema() === "terang", urutan = ["F", "C", "V1/V3", "A-", "A+", "grey"];
    var alfa = terang ? { F: 0.4, C: 0.55, "V1/V3": 0.8, "A-": 0.85, "A+": 0.85, grey: 0.95 } : { F: 0.4, C: 0.55, "V1/V3": 0.7, "A-": 0.8, "A+": 0.85, grey: 0.95 };
    urutan.forEach(function (k) {
      if (!terlihat[k]) return;
      // Tepi gelap pada tema terang menjaga kontras penanda ≥ 3:1 (WCAG 1.4.11); grey zone selalu bertepi agar menonjol.
      var tepi = k === "grey" || (terang && k !== "C" && k !== "F");
      ctx.fillStyle = W(k); ctx.globalAlpha = alfa[k];
      ctx.strokeStyle = k === "grey" ? PALET[tema()].garisTepi : "rgba(20,25,45,.55)"; ctx.lineWidth = k === "grey" ? 0.7 : 0.6;
      for (var i = 0; i < D.nama.length; i++) {
        if (kelas(i) !== k || D.P[i] == null || D.Rp[i] == null) continue;
        var x = X(D.P[i]), y = Y(D.Rp[i]); layar[2 * i] = x; layar[2 * i + 1] = y;
        penanda(k, x, y, tepi);
      }
    });
    ctx.globalAlpha = 1;
    [pilih, sorot].forEach(function (i, n) {
      if (i < 0 || layar[2 * i] < -1e3) return;
      var x = layar[2 * i], y = layar[2 * i + 1];
      ctx.strokeStyle = T.bin; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, n ? 6 : 8, 0, 7); ctx.stroke();
      if (n === 1 || i === pilih) {
        var t = D.nama[i] + (D.kepler[i] ? " · " + D.kepler[i] : "") + "  P = " + fmt(D.P[i], 2) + " hari, Rp = " + fmt(D.Rp[i], 2) + " R⊕";
        ctx.font = (App.hurufKanvas() + 0.5) + "px Inter, sans-serif"; var tw = ctx.measureText(t).width + 16, tx = Math.min(x + 10, w - tw - 4), ty = Math.max(y - 30, 4);
        ctx.fillStyle = T.tipLatar; ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.rect(tx, ty, tw, 24); ctx.fill(); ctx.stroke();
        ctx.fillStyle = T.tipTeks; ctx.textAlign = "left"; ctx.fillText(t, tx + 8, ty + 16.5); ctx.font = App.hurufKanvas() + "px Inter, sans-serif";
      }
    });
  }
  function terdekat(e, maks) {
    var r = kanvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = -1, bd = (maks || 9) * (maks || 9);
    for (var i = 0; i < D.nama.length; i++) {
      var dx = layar[2 * i] - mx, dy = layar[2 * i + 1] - my, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  // ---------- Detail ----------
  var NAMA_DISP = { C: "CONFIRMED", F: "FALSE POSITIVE", K: "CANDIDATE" };
  var modelShap = "XGB";
  var NAMA_MODEL = { XGB: "XGBoost", RF: "Random Forest", LR: "Logistic Regression", SVM: "Support Vector Machine" };
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }
  function htmlShap(j, m) {
    if (m === "SVM") return '<p class="catatan">Support Vector Machine (SVM) dengan kernel RBF (<i>Radial Basis Function</i>) tidak diberi atribusi di Bab 4. Fungsi keputusannya adalah jumlah fungsi kernel terhadap banyak <i>support vector</i>, sehingga tidak bisa diurai per fitur secara eksak seperti model pohon (TreeSHAP) atau model linear. KernelSHAP hanya memberi hampiran yang mahal dan bergantung pada data latar. Skor SVM tetap ditampilkan di atas, dan pada grey zone SVM paling sering sependapat dengan Logistic Regression.</p>';
    var phi = m === "XGB" ? D.kand.phi[j] : m === "RF" ? D.kand.phiRF[j] : D.kand.phiLR[j];
    var ev = m === "XGB" ? D.meta.ev : m === "RF" ? D.meta.evRF : D.meta.evLR;
    var acuan = D.kand.phi[j], X_ = D.kand.X[j], fitur = D.meta.fitur;
    var urut = phi.map(function (v, n) { return n; }).sort(function (a, b) { return Math.abs(phi[b]) - Math.abs(phi[a]); });
    var maks = Math.max.apply(null, phi.map(Math.abs)) || 1, total = ev + phi.reduce(function (a, b) { return a + b; }, 0);
    var beda = 0, adaBeda = [];
    var h = '<div class="air">' + urut.map(function (n) {
      var v = phi[n], lebar = Math.abs(v) / maks * 48, kiriP = v >= 0 ? 50 : 50 - lebar;
      var lawan = m !== "XGB" && v * acuan[n] < 0;
      if (lawan) { beda++; adaBeda.push(NAMA_FITUR[fitur[n]]); }
      return '<div class="r"><span title="' + fitur[n] + ': ' + (m === "RF" ? fmt(v, 3) : fmt(v, 2)) + '">' + (lawan ? '<b class="lawan" title="Arah berlawanan dengan XGBoost">⇄</b> ' : '') + NAMA_FITUR[fitur[n]] + ' = ' + (X_[n] == null ? "–" : fmt(X_[n], Math.abs(X_[n]) < 10 ? 2 : 0) + (SATUAN_FITUR[fitur[n]] || "")) + '</span>' +
        '<span class="trek" style="--nol:50%"><i style="left:' + kiriP + '%;width:' + lebar + '%;background:' + (v >= 0 ? W("positif") : W("negatif")) + '"></i></span></div>';
    }).join("") + '</div>';
    var ket;
    if (m === "XGB") ket = 'Satuan log-odds model XGBoost mentah (sebelum kalibrasi), dihitung dengan TreeSHAP. Nilai harapan φ<sub>0</sub> ' + fmt(ev, 2) + ' + jumlah SHAP = ' + fmt(total, 2) + ', setara peluang mentah ' + fmt(sigmoid(total), 2) + '.';
    else if (m === "RF") ket = 'Satuan peluang (fraksi suara pohon) Random Forest mentah sebelum kalibrasi, dihitung dengan TreeSHAP. Nilai harapan φ<sub>0</sub> ' + fmt(ev, 2) + ' (sekitar 0,5 karena pembobotan kelas W1) + jumlah SHAP = peluang mentah ' + fmt(total, 2) + '.';
    else ket = 'Satuan log-odds model Logistic Regression mentah (sebelum kalibrasi). Untuk model ini, kontribusi fitur ke-j adalah c<sub>j</sub> = β<sub>j</sub> z<sub>j</sub> (Pers. 3.13 tesis), dengan z<sub>j</sub> fitur yang sudah distandarkan terhadap data latih; untuk model linear ini sama dengan nilai SHAP-nya (Lundberg &amp; Lee, 2017). Nilai harapan φ<sub>0</sub> = <i>intercept</i> β<sub>0</sub> = ' + fmt(ev, 2) + ' + jumlah kontribusi = ' + (Math.abs(total) < 1e3 ? fmt(total, 2) : total.toExponential(1).replace(".", ",")) + ', setara peluang mentah ' + fmt(sigmoid(total), 2) + '.';
    var banding = m === "XGB" ? '' : ' Arah kontribusi ' + NAMA_MODEL[m] + ' sama dengan XGBoost pada ' + (10 - beda) + ' dari 10 fitur' + (beda ? '; berlawanan (⇄) pada ' + adaBeda.join(", ") + '.' : '.');
    return h + '<p class="catatan">Batang biru (ke kanan) menaikkan, batang merah jingga (ke kiri) menurunkan skor planet. ' + ket + banding + ' Panjang batang diskalakan per model, jadi bandingkan urutan dan arah, bukan panjang antarmodel. SHAP menjelaskan perilaku model, bukan status astrofisis kandidat.</p>';
  }
  function pilihKoi(i, ket) {
    pilih = i; gambar();
    var d = D.disp[i], h = '<span class="lencana-k" style="border-color:' + W(kelas(i)) + '">' + ikon(kelas(i), 11) + ' ' + NAMA_DISP[d] + (d === "K" ? " · " + esc(kelas(i)) : "") + '</span>' +
      '<h3 style="margin:8px 0 2px">' + esc(D.nama[i]) + (D.kepler[i] ? " · " + esc(D.kepler[i]) : "") + '</h3>' + (ket ? '<p class="catatan">' + esc(ket) + '</p>' : "");
    var baris = [["Periode", D.P[i], 4, " hari"], ["Radius planet", D.Rp[i], 2, " R⊕"], ["k = R<sub>p</sub>/R⋆", D.k[i], 4, ""], ["b", D.b[i], 3, ""],
      ["a/R⋆", D.aR[i], 2, ""], ["Kedalaman", D.dalam[i], 0, " ppm"], ["Durasi", D.dur[i], 2, " jam"], ["SNR model", D.snr[i], 1, ""],
      ["T<sub>eff</sub>", D.Teff[i], 0, " K"], ["T<sub>eq</sub>", D.Teq[i], 0, " K"]];
    h += '<table class="tabel-mini">' + baris.map(function (b) { return "<tr><td>" + b[0] + "</td><td>" + (b[1] == null ? "–" : fmt(b[1], b[2]) + b[3]) + "</td></tr>"; }).join("") + "</table>";
    if (d === "K") {
      var j = D.ik[i], sk = D.kand.skor, wm = { RF: W("RF"), XGB: W("XGB"), LR: W("LR"), SVM: W("SVM") };
      h += '<h3 style="margin-top:14px">Skor peluang planet dari 4 model (Bab 4)</h3>' + ["RF", "XGB", "LR", "SVM"].map(function (m) {
        var v = sk[m][j];
        return '<div class="batang"><span>' + m + '</span><span class="isi"><i style="width:' + (v * 100) + '%;background:' + wm[m] + '"></i></span><span class="mono">' + fmt(v, 2) + '</span></div>';
      }).join("") + '<p class="catatan">' + KET_KELOMPOK[kelas(i)] + '</p>';
      h += '<h3 style="margin-top:14px">Mengapa model menilai begini? (SHAP)</h3>' +
        '<div class="saklar saklar-model" role="group" aria-label="Pilih model yang dijelaskan">' + ["XGB", "RF", "LR", "SVM"].map(function (m) {
          return '<button data-m="' + m + '"' + (m === modelShap ? ' class="aktif"' : '') + '>' + NAMA_MODEL[m] + '</button>';
        }).join("") + '</div><div id="isi-shap"></div>';
    }
    var bisa = D.k[i] != null && D.b[i] != null && D.aR[i] != null;
    h += '<div class="baris">' + (bisa ? '<button class="utama" id="tbl-muat-koi">Muat ke simulator</button>' : '<span class="catatan">Parameter transit tidak lengkap.</span>') + '</div>';
    el("detail-koi").innerHTML = h;
    if (d === "K") {
      var jj = D.ik[i];
      el("detail-koi").querySelectorAll(".saklar-model button").forEach(function (t) {
        t.onclick = function () {
          modelShap = t.dataset.m;
          el("detail-koi").querySelectorAll(".saklar-model button").forEach(function (u) { u.classList.toggle("aktif", u === t); });
          el("isi-shap").innerHTML = htmlShap(jj, modelShap);
        };
      });
      el("isi-shap").innerHTML = htmlShap(jj, modelShap);
    }
    if (bisa) el("tbl-muat-koi").onclick = function () {
      App.muatKoi({ k: D.k[i], b: D.b[i], aR: D.aR[i], P: D.P[i], u1: D.u1[i], u2: D.u2[i], Teff: D.Teff[i],
        Rs: D.Rp[i] && D.k[i] ? D.Rp[i] / (109.2 * D.k[i]) : null, dur: D.dur[i] },
        '<span class="lencana-k" style="border-color:' + W(kelas(i)) + '">' + ikon(kelas(i), 11) + ' ' + NAMA_DISP[d] + '</span><h3 style="margin:8px 0 0">' + esc(D.nama[i]) + (D.kepler[i] ? " · " + esc(D.kepler[i]) : "") + '</h3>' + (ket ? '<p class="catatan">' + esc(ket) + '</p>' : ""));
    };
  }

  // ---------- Cari & sorotan ----------
  function cari(q) {
    q = q.trim().toLowerCase().replace(/\s+/g, " "); if (!q) return -1;
    for (var i = 0; i < D.nama.length; i++) if (D.nama[i].toLowerCase() === q || D.kepler[i].toLowerCase() === q) return i;
    for (i = 0; i < D.nama.length; i++) if (D.nama[i].toLowerCase().indexOf(q) >= 0 || D.kepler[i].toLowerCase().indexOf(q) >= 0) return i;
    return -1;
  }
  el("cari-koi").addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return;
    muatData(function () { var i = cari(e.target.value); if (i >= 0) pilihKoi(i); else App.toast("KOI tidak ditemukan"); });
  });
  var SOROT = (window.DATA_TERTANAM && window.DATA_TERTANAM.koi.koi) || [];
  el("sorotan").innerHTML = SOROT.map(function (e, n) { return '<button data-n="' + n + '">' + esc(e.nama || e.koi) + ' <span class="redup">' + esc(e.disposisi.toLowerCase()) + '</span></button>'; }).join("");
  el("sorotan").querySelectorAll("button").forEach(function (b) {
    b.onclick = function () { var e = SOROT[+b.dataset.n]; muatData(function () { var i = cari(e.koi); if (i >= 0) pilihKoi(i, e.keterangan); }); };
  });

  window.addEventListener("tab", function (e) { if (e.detail === "peta") muatData(function () { ukur(); gambar(); }); });
  window.addEventListener("resize", function () { if (ctx && App.tabAktif() === "peta") { ukur(); gambar(); } });
})();
