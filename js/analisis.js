/* analisis.js — Lab Analisis: masalah invers (cocokkan model ke data berderau). */
(function () {
  "use strict";
  var F = window.Fisika, App = window.App, fmt = App.fmt;
  var el = function (id) { return document.getElementById(id); };
  var M = null;          // misteri: {benar, data, obs, h}
  var fit = { k: 0.05, b: 0.5, aR: 15 };
  var riwayatNM = null, petaChi = null, terungkap = false, biji = 101;

  var TINGKAT = {
    mudah: { k: [0.08, 0.14], P: [1, 5], cdpp: 40, b: 0.7 },
    sedang: { k: [0.03, 0.06], P: [3, 30], cdpp: 120, b: 0.85 },
    sulit: { k: [0.012, 0.025], P: [8, 60], cdpp: 220, b: 0.9 }
  };

  function misteriBaru() {
    biji = (biji * 48271 + 7) % 2147483647;
    var r = F.acak(biji), t = TINGKAT[el("tingkat").value];
    function U(a) { return a[0] + (a[1] - a[0]) * r.u(); }
    var Teff = 4500 + 2000 * r.u(), rho = 0.7 + 1.5 * r.u(), P = Math.exp(U([Math.log(t.P[0]), Math.log(t.P[1])]));
    var b = { k: U(t.k), b: t.b * r.u(), P: P, aR: F.aRdariDensitas(rho, P), Teff: Teff, cdpp: t.cdpp, hariAmat: 1460 };
    var ld = F.ldDariTeff(Teff, 4.4); b.u1 = ld.u1; b.u2 = ld.u2;
    var h = App.jendelaJam(b);
    var o = App.buatObservasi(b, h, biji);
    M = { benar: b, obs: o, h: h, data: { t: o.bin.t, f: o.bin.f, s: o.bin.s } };
    terungkap = false; riwayatNM = null; petaChi = null;
    var dalam = 1 - Math.min.apply(null, o.bin.f);
    fit = { k: Math.sqrt(Math.max(1e-5, dalam)), b: 0.5, aR: F.aRdariDensitas(1.41, P) };
    el("info-misteri").textContent = "P = " + fmt(P, 3) + " hari · Teff = " + fmt(Teff, 0) + " K · CDPP = " + t.cdpp + " ppm · " + o.nTr + " transit";
    el("ket-fit").textContent = "";
    el("hasil-inv").innerHTML = "";
    segarkan(); isiDariModel();
  }

  function paramFit() { var b = M.benar; return { k: fit.k, b: fit.b, aR: fit.aR, P: b.P, u1: b.u1, u2: b.u2 }; }
  function chi() { return F.chi2(M.data, paramFit(), 100); }

  // penggeser cocokan
  var PG = [
    { id: "k", label: "k", min: 0.005, max: 0.3, step: 0.0005, desimal: 4 },
    { id: "b", label: "b", min: 0, max: 1.3, step: 0.005, desimal: 3 },
    { id: "aR", label: "a/R<sub>⋆</sub>", min: 2, max: 300, log: true, desimal: 2 }
  ].map(function (d) {
    return App.buatPenggeser(d, el("pg-fit"), function () { return fit[d.id]; }, function (v) { fit[d.id] = v; segarkan(); });
  });

  function segarkan() {
    PG.forEach(function (e) { e.segarkan(); });
    if (!M) return;
    var c = chi(), dof = M.data.t.length - 3, cr = c / dof;
    var fp = paramFit(), rho = F.densitasBintang(fp.P, fp.aR);
    el("angka-fit").innerHTML =
      '<div class="' + (cr < 1.5 ? "baik" : "") + '"><span>χ²</span><b>' + fmt(c, 1) + '</b></div>' +
      '<div class="' + (cr < 1.5 ? "baik" : cr > 4 ? "buruk" : "") + '"><span>χ² tereduksi</span><b>' + fmt(cr, 2) + '</b><small>dof = ' + dof + '</small></div>' +
      '<div><span>ρ⋆ cocokan</span><b>' + fmt(rho, 2) + '</b><small>g/cm³</small></div>';
  }

  // ---------- Grafik data ----------
  new p5(function (p) {
    var uk;
    p.setup = function () { uk = App.ukuranWadah("kanvas-analisis", 0.56, 500); p.createCanvas(uk.w, uk.h).parent("kanvas-analisis"); };
    p.windowResized = function () { uk = App.ukuranWadah("kanvas-analisis", 0.56, 500); p.resizeCanvas(uk.w, uk.h); };
    p.draw = function () {
      if (App.tabAktif() !== "analisis" || !M) return;
      var h = M.h, n = 200, tm = [], fm = [], tb = [], fb = [], fp = paramFit();
      for (var i = 0; i < n; i++) {
        var t = -h + 2 * h * i / (n - 1); tm.push(t); fm.push(F.fluksPadaJam(t, fp, 120));
        if (terungkap) { tb.push(t); fb.push(F.fluksPadaJam(t, M.benar, 120)); }
      }
      var daftar = [{ t: tm, f: fm, warna: App.WARNA.kurva, label: "model Anda", cahaya: true }];
      if (terungkap) daftar.push({ t: tb, f: fb, warna: App.WARNA.kontak, putus: true, tebal: 1.8, label: "jawaban" });
      App.gambarKurva(p, uk.w, uk.h, daftar, { tmin: -h, tmax: h, skalaDari: { t: M.data.t, f: M.data.f }, titik: M.obs, bin: M.obs.bin,
        residu: function (t) { return F.fluksPadaJam(t, fp, 120); }, labelBin: "data dibin ±1σ" });
    };
  });

  // ---------- Auto-fit Nelder–Mead ----------
  el("tbl-autofit").onclick = function () {
    if (!M) return;
    var b0 = M.benar, tombol = el("tbl-autofit"); tombol.disabled = true;
    function f(x) {
      var k = Math.abs(x[0]), b = Math.abs(x[1]), aR = Math.exp(x[2]);
      if (aR < 1.5 || k > 0.5 || b > 1.5) return 1e12;
      return F.chi2(M.data, { k: k, b: b, aR: aR, P: b0.P, u1: b0.u1, u2: b0.u2 }, 80);
    }
    var t0 = performance.now();
    // beberapa titik awal b untuk menghindari minimum lokal
    var terbaik = null;
    [0.2, 0.5, 0.8].forEach(function (bAwal) {
      var r = F.nelderMead(f, [fit.k, bAwal, Math.log(fit.aR)], [fit.k * 0.2, 0.15, 0.25], 400, 1e-10);
      if (!terbaik || r.fx < terbaik.fx) terbaik = r;
    });
    var ms = Math.round(performance.now() - t0);
    riwayatNM = terbaik.riwayat.map(function (x) { return [Math.abs(x[1]), Math.exp(x[2])]; });
    var langkah = terbaik.riwayat, i = 0;
    (function animasi() {
      var x = langkah[Math.min(i, langkah.length - 1)];
      fit.k = Math.abs(x[0]); fit.b = Math.abs(x[1]); fit.aR = Math.exp(x[2]); segarkan();
      i += Math.max(1, Math.round(langkah.length / 45));
      if (i < langkah.length + Math.round(langkah.length / 45)) requestAnimationFrame(animasi);
      else {
        tombol.disabled = false; isiDariModel();
        el("ket-fit").textContent = "Nelder–Mead konvergen dalam " + langkah.length + " iterasi (" + ms + " ms, 3 titik awal b). Simpleks bergerak di ruang (k, b, ln a/R⋆) tanpa memerlukan turunan fungsi.";
        hitungPeta();
      }
    })();
  };

  // ---------- Ungkap jawaban ----------
  el("tbl-ungkap").onclick = function () {
    if (!M) return;
    terungkap = true;
    var b = M.benar, baris = [["k", fit.k, b.k, 4], ["b", fit.b, b.b, 3, true], ["a/R⋆", fit.aR, b.aR, 2],
      ["ρ⋆ (g/cm³)", F.densitasBintang(b.P, fit.aR), F.densitasBintang(b.P, b.aR), 2],
      ["R_p (R⊕, R⋆=1 R☉)", 109.2 * fit.k, 109.2 * b.k, 2]];
    el("ket-fit").innerHTML = '<table class="tabel-mini"><tr><th>Parameter</th><th>Cocokan</th><th>Jawaban</th><th>Galat</th></tr>' +
      baris.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + fmt(r[1], r[3]) + "</td><td>" + fmt(r[2], r[3]) + "</td><td>" +
        (r[4] ? (r[1] >= r[2] ? "+" : "−") + fmt(Math.abs(r[1] - r[2]), 3) : fmt(100 * (r[1] - r[2]) / r[2], 1) + "%") + "</td></tr>"; }).join("") + "</table>" +
      '<p class="catatan">k biasanya paling tepat; b dan a/R⋆ meleset bersama karena degenerasi (lihat peta χ²). Pada data nyata, degenerasi ini dipecahkan dengan data berkadens lebih rapat atau dengan densitas bintang dari spektroskopi (Pers. 2.8).</p>';
    if (petaChi) gambarPeta();
  };

  // ---------- Inversi analitik ----------
  function isiDariModel() {
    if (!M) return;
    var fp = paramFit(), d = F.durasi(fp.P, fp.aR, fp.k, fp.b);
    var dalam = F.statusTransit(fp.k, fp.b) === "tidak" ? 0 : 1 - F.fluks(fp.b, fp.k, fp.u1, fp.u2, 300);
    el("inv-dF").value = Math.round(dalam * 1e6); el("inv-tT").value = (d.T14 * 24).toFixed(3); el("inv-tF").value = (d.T23 * 24).toFixed(3);
  }
  el("tbl-isi-inv").onclick = isiDariModel;
  el("tbl-inversi").onclick = function () {
    if (!M) return;
    var dF = parseFloat(String(el("inv-dF").value).replace(",", ".")) * 1e-6;
    var tT = parseFloat(String(el("inv-tT").value).replace(",", ".")), tF = parseFloat(String(el("inv-tF").value).replace(",", "."));
    if (!(dF > 0 && tT > 0 && tF >= 0 && tF < tT)) { App.toast("Isi ΔF > 0 dan 0 ≤ t_F < t_T"); return; }
    var r = F.inversiSMO(dF, tT, tF, M.benar.P);
    var baris = [["k = √ΔF", r.k, fit.k, 4], ["b", r.b, fit.b, 3], ["a/R⋆", r.aR, fit.aR, 2], ["ρ⋆ (g/cm³)", r.rho, F.densitasBintang(M.benar.P, fit.aR), 2], ["i (°)", r.i, F.inklinasi(fit.aR, fit.b), 2]];
    el("hasil-inv").innerHTML = '<table class="tabel-mini"><tr><th>Besaran</th><th>Inversi analitik</th><th>Cocokan χ²</th></tr>' +
      baris.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + fmt(x[1], x[3]) + "</td><td>" + fmt(x[2], x[3]) + "</td></tr>"; }).join("") + "</table>" +
      '<p class="catatan">' + (r.sah ? "" : "Kombinasi t<sub>T</sub>, t<sub>F</sub> tidak fisis (b² &lt; 0). ") +
      "Rumus Seager–Mallén-Ornelas mengandaikan tanpa limb darkening. Karena kedalaman yang teramati mengandung efek limb darkening, k = √ΔF cenderung sedikit terlalu besar, dan kesalahan itu merambat ke b dan a/R⋆. Itulah sebabnya analisis modern memakai pencocokan model penuh (Mandel–Agol) seperti kolom kanan.</p>";
  };

  // ---------- Peta χ² ----------
  var pPeta;
  function hitungPeta() {
    if (!M) return;
    var nb = 48, na = 48, bMaks = Math.min(1.3, 1 + fit.k), aMin = fit.aR / 1.8, aMaks = fit.aR * 1.6;
    var grid = new Float64Array(nb * na), j = 0, tombol = el("tbl-peta-chi");
    var fp = paramFit(), chiMin = Infinity;
    tombol.disabled = true;
    (function baris() {
      var t0 = performance.now();
      while (j < na && performance.now() - t0 < 30) {
        var aR = aMin * Math.pow(aMaks / aMin, j / (na - 1));
        for (var i = 0; i < nb; i++) {
          var c = F.chi2(M.data, { k: fp.k, b: bMaks * i / (nb - 1), aR: aR, P: fp.P, u1: fp.u1, u2: fp.u2 }, 60);
          grid[j * nb + i] = c; if (c < chiMin) chiMin = c;
        }
        j++;
      }
      tombol.textContent = "Menghitung " + Math.round(100 * j / na) + "%";
      if (j < na) setTimeout(baris, 0);
      else {
        petaChi = { grid: grid, nb: nb, na: na, bMaks: bMaks, aMin: aMin, aMaks: aMaks, chiMin: Math.min(chiMin, chi()) };
        tombol.disabled = false; tombol.textContent = "Hitung ulang peta"; gambarPeta();
      }
    })();
  }
  el("tbl-peta-chi").onclick = hitungPeta;
  var PALET = [[4, 6, 30], [40, 11, 84], [101, 21, 110], [159, 42, 99], [212, 72, 66], [245, 125, 21], [250, 193, 39], [252, 255, 164]];
  function warnaPeta(d) {      // Δχ² → palet mirip "inferno" (lembah = terang), skala log
    var x = Math.max(0, Math.min(1, 1 - Math.log10(1 + d) / Math.log10(1 + 2e4))) * (PALET.length - 1);
    var i = Math.min(PALET.length - 2, Math.floor(x)), s = x - i, a = PALET[i], b = PALET[i + 1];
    return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2])];
  }
  function gambarPeta() { if (pPeta) pPeta.redraw(); }
  pPeta = new p5(function (p) {
    var uk;
    p.setup = function () { uk = App.ukuranWadah("kanvas-chi", 0.5, 420); p.createCanvas(uk.w, uk.h).parent("kanvas-chi"); p.noLoop(); window.addEventListener("tema", function () { p.redraw(); }); };
    p.windowResized = function () { uk = App.ukuranWadah("kanvas-chi", 0.5, 420); p.resizeCanvas(uk.w, uk.h); p.redraw(); };
    p.draw = function () {
      p.background(App.WARNA.latar); p.textFont("Inter"); p.textSize(App.hurufKanvas());
      if (!petaChi) { p.fill(App.WARNA.teks); p.noStroke(); p.textAlign(p.CENTER, p.CENTER); p.text("Jalankan Auto-fit atau tekan Hitung peta", uk.w / 2, uk.h / 2); return; }
      var m = petaChi, kiri = 60, atas = 14, kanan = 16, bawah = 40, w = uk.w - kiri - kanan, h = uk.h - atas - bawah;
      var cw = w / m.nb, ch = h / m.na;
      p.noStroke();
      for (var j = 0; j < m.na; j++) for (var i = 0; i < m.nb; i++) {
        var c = warnaPeta(m.grid[j * m.nb + i] - m.chiMin); p.fill(c[0], c[1], c[2]);
        p.rect(kiri + i * cw, atas + h - (j + 1) * ch, cw + 0.6, ch + 0.6);
      }
      // kontur 1σ, 2σ, 3σ: tepi sel yang melintasi ambang
      [[2.30, [255, 255, 255, 230]], [6.18, [255, 255, 255, 140]], [11.83, [255, 255, 255, 70]]].forEach(function (lv) {
        p.stroke(lv[1][0], lv[1][1], lv[1][2], lv[1][3]); p.strokeWeight(1.6);
        for (var j = 0; j < m.na; j++) for (var i = 0; i < m.nb; i++) {
          var v = m.grid[j * m.nb + i] - m.chiMin < lv[0], x0 = kiri + i * cw, y0 = atas + h - (j + 1) * ch;
          if (i + 1 < m.nb && (m.grid[j * m.nb + i + 1] - m.chiMin < lv[0]) !== v) p.line(x0 + cw, y0, x0 + cw, y0 + ch);
          if (j + 1 < m.na && (m.grid[(j + 1) * m.nb + i] - m.chiMin < lv[0]) !== v) p.line(x0, y0, x0 + cw, y0);
        }
      });
      var X = function (b) { return kiri + b / m.bMaks * w; };
      var Y = function (a) { return atas + h - Math.log(a / m.aMin) / Math.log(m.aMaks / m.aMin) * h; };
      // sumbu
      p.fill(App.WARNA.teks); p.textAlign(p.CENTER, p.TOP);
      for (var b = 0; b <= m.bMaks + 1e-9; b += 0.2) p.text(fmt(b, 1), X(b), atas + h + 6);
      p.text("parameter tumbukan b", kiri + w / 2, uk.h - 16);
      p.textAlign(p.RIGHT, p.CENTER);
      for (var q = 0; q <= 4; q++) { var a = m.aMin * Math.pow(m.aMaks / m.aMin, q / 4); p.text(fmt(a, 1), kiri - 6, Y(a)); }
      p.push(); p.translate(14, atas + h / 2); p.rotate(-Math.PI / 2); p.textAlign(p.CENTER, p.CENTER); p.text("a/R⋆ (skala log)", 0, 0); p.pop();
      // jalur Nelder–Mead
      if (riwayatNM) {
        p.noFill(); p.stroke(92, 200, 255, 150); p.strokeWeight(1); p.beginShape();
        riwayatNM.forEach(function (x) { if (x[0] <= m.bMaks && x[1] > m.aMin && x[1] < m.aMaks) p.vertex(X(x[0]), Y(x[1])); }); p.endShape();
      }
      p.stroke(255); p.strokeWeight(2); var xb = X(fit.b), yb = Y(fit.aR); p.line(xb - 6, yb, xb + 6, yb); p.line(xb, yb - 6, xb, yb + 6);
      if (terungkap) { p.noStroke(); p.fill(61, 220, 151); p.circle(X(M.benar.b), Y(M.benar.aR), 11); }
      // legenda
      var lg = [["kontur 1σ/2σ/3σ", [255, 255, 255]], ["jalur Nelder–Mead", [92, 200, 255]], ["cocokan", [255, 255, 255]]].concat(terungkap ? [["jawaban", [61, 220, 151]]] : []);
      p.noStroke(); p.textAlign(p.LEFT, p.CENTER);
      var xl = kiri + 8;
      lg.forEach(function (l) { var x = xl; xl += 26 + p.textWidth(l[0]); p.fill(l[1][0], l[1][1], l[1][2]); p.rect(x, atas + 8, 10, 10, 2); p.fill(App.WARNA.bin); p.text(l[0], x + 14, atas + 13); });
    };
  });

  el("tbl-misteri").onclick = misteriBaru;
  window.addEventListener("tab", function (e) { if (e.detail === "analisis" && !M) misteriBaru(); if (e.detail === "analisis") setTimeout(gambarPeta, 50); });
})();
