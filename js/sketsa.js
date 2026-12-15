/* sketsa.js — gambar p5.js: bintang realistis (2D), orbit 3D, dan kurva cahaya dengan data observasi. */
(function () {
  "use strict";
  var F = window.Fisika, App = window.App, S = App.S;
  var W = App.WARNA;   // palet grafik; isinya diganti App.aturTema (gelap / proyektor)

  var anim = { tJam: 0, jalan: true, kecepatan: 1 };
  var kurva = null, pembanding = null, perluBintang = true, mode = "2d";
  var obs = null, bijiObs = 11;

  // ---------- Hitung kurva model dan data observasi sintetis ----------
  function hitungKurva() {
    var h = App.jendelaJam();
    kurva = F.kurvaCahaya(Object.assign({}, S, { n: 200 }), 260, h);
    kurva.d = F.durasi(S.P, S.aR, S.k, S.b);
    if (Math.abs(anim.tJam) > h) anim.tJam = -h;
    obs = S.data ? buatObservasi(S, h, bijiObs) : null;
  }
  /* Data terlipat (phase-folded) dengan kadens 29,4 menit ala Kepler.
     Derau per titik σ = CDPP₆,₅ √(6,5 / 0,49). Bin dibangkitkan dengan derau sebenarnya
     dari seluruh titik misi, sehingga presisinya jujur walau titik yang digambar dibatasi. */
  function buatObservasi(p, h, biji) {
    var r = F.acak(biji), sn = F.snrDeteksi(p, p.cdpp, p.hariAmat, 0.9);
    var kadens = 29.4 / 60, sig = p.cdpp * 1e-6 * Math.sqrt(6.5 / kadens);
    var nAsli = Math.max(sn.nTransit, 0) * (2 * h / kadens);
    if (nAsli < 1) return { kosong: true };
    var nGambar = Math.min(2200, Math.max(30, Math.round(nAsli)));
    var t = [], f = [];
    for (var i = 0; i < nGambar; i++) {
      var jam = -h + 2 * h * r.u();
      t.push(jam); f.push(F.fluksPadaJam(jam, p, 90) + sig * r.n());
    }
    var nb = Math.min(60, Math.max(12, Math.round(nAsli / 3))), bt = [], bf = [], bs = [];
    var sigBin = sig / Math.sqrt(Math.max(1, nAsli / nb));
    for (var j = 0; j < nb; j++) {
      var tb = -h + (j + 0.5) * 2 * h / nb;
      bt.push(tb); bf.push(F.fluksPadaJam(tb, p, 150) + sigBin * r.n()); bs.push(sigBin);
    }
    return { t: t, f: f, sig: sig, bin: { t: bt, f: bf, s: bs }, nAsli: Math.round(nAsli), nTr: sn.nTransit };
  }
  App.buatObservasi = buatObservasi;
  App.kurvaSekarang = function () { return kurva; };
  App.observasiSekarang = function () { return obs && !obs.kosong ? obs : null; };
  App.pembandingSekarang = function () { return pembanding; };

  // ---------- Gambar grafik generik ----------
  // daftar: [{t, f, warna, tebal, putus, label}] ; opsi: {tmin, tmax, skalaDari, kontak, titik:{t,f}, bin:{t,f,s}, residu:fnModel}
  App.gambarKurva = function (p, w, h, daftar, opsi) {
    opsi = opsi || {};
    var kiri = 64, kanan = 14, atas = 26, bawahUtama = 38;
    var tinggiRes = opsi.residu && opsi.bin ? Math.round(h * 0.22) : 0;
    var bawah = bawahUtama + tinggiRes;
    p.background(W.latar);
    var semua = daftar.filter(function (d) { return d && d.t && d.t.length; });
    if (!semua.length) { p.fill(W.teks); p.noStroke(); p.textAlign(p.CENTER, p.CENTER); p.text("Belum ada data", w / 2, h / 2); return null; }
    var tmin = opsi.tmin, tmax = opsi.tmax;
    var fmin = 1, acuan = opsi.skalaDari ? [].concat(opsi.skalaDari) : semua;
    acuan.forEach(function (d) { for (var i = 0; i < d.f.length; i++) if (d.t[i] >= tmin && d.t[i] <= tmax) fmin = Math.min(fmin, d.f[i]); });
    var dalam = Math.max(1 - fmin, 30e-6), pita = 0;
    if (opsi.bin) pita = 3.2 * opsi.bin.s[0];
    var y0 = 1 - Math.max(dalam * 1.18, dalam + pita), y1 = 1 + Math.max(dalam * 0.14, pita);
    var pakaiPpm = (y1 - y0) < 0.006;
    var X = function (t) { return kiri + (t - tmin) / (tmax - tmin) * (w - kiri - kanan); };
    var Y = function (f) { return atas + (y1 - f) / (y1 - y0) * (h - atas - bawah); };
    p.textFont("Inter"); p.textSize(App.hurufKanvas()); p.strokeWeight(1);
    // Langkah sumbu y dilonggarkan bila jarak antarlabel kurang dari 1,8 × tinggi huruf (kanvas pendek atau mode kelas)
    var ly = langkahRapi((y1 - y0) / 5), hs = App.hurufKanvas();
    while (ly / (y1 - y0) * (h - atas - bawah) < 1.8 * hs) ly = langkahBerikut(ly);
    for (var v = Math.ceil(y0 / ly) * ly; v <= y1 + 1e-12; v += ly) {
      p.stroke(W.grid); p.line(kiri, Y(v), w - kanan, Y(v));
      p.noStroke(); p.fill(W.teks); p.textAlign(p.RIGHT, p.CENTER);
      var lab = pakaiPpm ? (Math.round((v - 1) * 1e6) || 0).toLocaleString("id-ID") : ((+((v - 1) * 100).toFixed(4)) || 0).toLocaleString("id-ID", { maximumFractionDigits: 3 });
      p.text(lab, kiri - 7, Y(v));
    }
    var lt = langkahRapi((tmax - tmin) / 6), dasar = h - bawah;
    for (var u = Math.ceil(tmin / lt) * lt; u <= tmax + 1e-9; u += lt) {
      p.stroke(W.grid); p.line(X(u), atas, X(u), dasar);
      p.noStroke(); p.fill(W.teks); p.textAlign(p.CENTER, p.TOP); p.text((+u.toFixed(2)).toLocaleString("id-ID"), X(u), h - bawahUtama + 6);
    }
    p.textAlign(p.CENTER, p.BOTTOM); p.text("waktu dari tengah transit (jam)", (kiri + w - kanan) / 2, h - 3);
    p.push(); p.translate(14, (atas + dasar) / 2); p.rotate(-Math.PI / 2); p.textAlign(p.CENTER, p.CENTER);
    p.text(pakaiPpm ? "Δ fluks (ppm)" : "Δ fluks (%)", 0, 0); p.pop();
    var ctx = p.drawingContext;
    if (opsi.kontak) {
      var tk = [["I", -opsi.kontak.T14 / 2], ["IV", opsi.kontak.T14 / 2]];
      if (opsi.kontak.T23 > 0) tk.push(["II", -opsi.kontak.T23 / 2], ["III", opsi.kontak.T23 / 2]);
      tk.forEach(function (c) {
        var x = X(c[1]); if (x < kiri || x > w - kanan) return;
        p.stroke(W.kontak); ctx.setLineDash([3, 4]); p.line(x, atas, x, dasar); ctx.setLineDash([]);
        p.noStroke(); p.fill(W.kontak); p.textAlign(p.CENTER, p.BOTTOM); p.text(c[0], x, atas - 3);
      });
    }
    ctx.save(); ctx.beginPath(); ctx.rect(kiri, atas - 2, w - kiri - kanan, dasar - atas + 4); ctx.clip();
    if (opsi.titik) {
      ctx.fillStyle = W.titik;
      for (var i = 0; i < opsi.titik.t.length; i++) ctx.fillRect(X(opsi.titik.t[i]) - 1, Y(opsi.titik.f[i]) - 1, 2, 2);
    }
    semua.forEach(function (d) {
      p.noFill(); p.stroke(d.warna || W.kurva); p.strokeWeight(d.tebal || 2.4);
      ctx.setLineDash(d.putus ? [6, 5] : []);
      if (d.cahaya) { ctx.shadowColor = d.warna || W.kurva; ctx.shadowBlur = 10; }
      p.beginShape();
      for (var i = 0; i < d.t.length; i++) if (d.t[i] >= tmin && d.t[i] <= tmax) p.vertex(X(d.t[i]), Y(d.f[i]));
      p.endShape(); ctx.setLineDash([]); ctx.shadowBlur = 0;
    });
    if (opsi.bin) {
      var bn = opsi.bin; p.strokeWeight(1.2);
      for (var j = 0; j < bn.t.length; j++) {
        var x = X(bn.t[j]), yv = Y(bn.f[j]);
        p.stroke(W.galat); p.line(x, Y(bn.f[j] - bn.s[j]), x, Y(bn.f[j] + bn.s[j]));
        p.noStroke(); p.fill(W.bin); p.circle(x, yv, 5);
      }
    }
    ctx.restore();
    // residu
    if (tinggiRes) {
      var rAtas = h - bawahUtama - tinggiRes + 10, rBawah = h - bawahUtama - 4, sMax = 3.5 * opsi.bin.s[0];
      var Yr = function (r) { return (rAtas + rBawah) / 2 - r / sMax * (rBawah - rAtas) / 2; };
      p.noStroke(); p.fill(130, 150, 220, 22); p.rect(kiri, Yr(opsi.bin.s[0]), w - kiri - kanan, Yr(-opsi.bin.s[0]) - Yr(opsi.bin.s[0]));
      p.stroke(W.grid); p.line(kiri, Yr(0), w - kanan, Yr(0));
      p.noStroke(); p.fill(W.teks); p.textAlign(p.RIGHT, p.CENTER); p.text("residu", kiri - 7, Yr(0));
      for (var q = 0; q < opsi.bin.t.length; q++) {
        var rr = Math.max(-sMax, Math.min(sMax, opsi.bin.f[q] - opsi.residu(opsi.bin.t[q])));
        p.fill(W.bin); p.circle(X(opsi.bin.t[q]), Yr(rr), 4);
      }
    }
    // legenda
    var isiLeg = w < 480 ? [] : semua.concat(opsi.bin ? [{ label: opsi.labelBin || "data dibin ±1σ", warna: W.bin }] : []).filter(function (d) { return d.label; });
    var lg = dasar - 10 - 15 * (isiLeg.length - 1);
    isiLeg.forEach(function (d) {
      p.noStroke(); p.fill(d.warna || W.kurva); p.rect(kiri + 10, lg - 1, 12, 3);
      p.fill(W.teks); p.textAlign(p.LEFT, p.CENTER); p.text(d.label, kiri + 28, lg); lg += 15;
    });
    return { X: X, Y: Y };
  };
  function langkahBerikut(s) {
    var e = Math.pow(10, Math.floor(Math.log10(s) + 1e-9)), m = Math.round(s / e);
    return (m === 1 ? 2 : m === 2 ? 5 : 10) * e;
  }
  function langkahRapi(x) {
    var e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e;
  }
  // fraksiVh: di layar lebar (dua kolom), tinggi kanvas dibatasi sebagian tinggi jendela
  // agar animasi dan kurva cahaya muat dalam satu layar tanpa menggulir.
  App.ukuranWadah = function (id, rasio, maks, fraksiVh) {
    var el = document.getElementById(id);
    var w = Math.max(280, el.clientWidth || 600);
    if (w < 520) rasio *= 1.25;
    var h = Math.min(w * rasio, maks || 9999);
    if (fraksiVh && window.innerWidth > 920) h = Math.min(h, Math.max(200, window.innerHeight * fraksiVh));
    return { w: w, h: Math.round(h) };
  };

  // ---------- Bintang 2D realistis ----------
  new p5(function (p) {
    var uk, bintang, butir, latar = [];
    function jari() { return Math.min(uk.w * 0.27, uk.h * 0.37); }
    function siapkanButir(R) {   // tekstur granulasi: derau bernilai acak yang dihaluskan
      var n = Math.ceil(2 * R + 4); butir = p.createGraphics(n, n); butir.pixelDensity(1); butir.noStroke();
      var r = F.acak(3);
      for (var i = 0; i < n * n / 6; i++) {
        var a = 0.6 + 1.4 * r.u(); butir.fill(r.u() < 0.55 ? 0 : 255, 7 + 7 * r.u());
        butir.circle(r.u() * n, r.u() * n, a);
      }
      butir.filter(p.BLUR, 1.5);
    }
    function siapkanBintang() {
      var R = jari(), n = Math.ceil(2 * R + 4), c = F.warnaTampilan(S.Teff);
      bintang = p.createGraphics(n, n); bintang.pixelDensity(Math.min(2, p.pixelDensity())); bintang.noStroke();
      var langkah = 120;
      for (var j = langkah; j >= 1; j--) {
        var r = j / langkah, I = Math.max(0, Math.min(1, F.intensitas(r - 0.5 / langkah, S.u1, S.u2)));
        var hangat = 1 - 0.22 * (1 - I);        // tepi sedikit lebih merah (lebih dingin)
        var terang = 0.18 + 0.82 * I;           // tepi tetap terlihat di layar
        bintang.fill(Math.min(255, c[0] * terang * 1.02), c[1] * terang * hangat, c[2] * terang * hangat * hangat);
        bintang.circle(n / 2, n / 2, 2 * R * r);
      }
      if (!butir || butir.width !== n) siapkanButir(R);
      bintang.drawingContext.save();
      bintang.drawingContext.beginPath(); bintang.drawingContext.arc(n / 2, n / 2, R - 0.5, 0, 7); bintang.drawingContext.clip();
      bintang.image(butir, 0, 0);
      bintang.drawingContext.restore();
      perluBintang = false;
    }
    p.setup = function () {
      uk = App.ukuranWadah("kanvas-langit", 0.56, 520, 0.34);
      p.createCanvas(uk.w, uk.h).parent("kanvas-langit");
      var r = F.acak(5); for (var i = 0; i < 160; i++) latar.push([r.u(), r.u(), r.u()]);
      hitungKurva(); siapkanBintang();
    };
    p.windowResized = function () {
      if (mode !== "2d") return;
      uk = App.ukuranWadah("kanvas-langit", 0.56, 520, 0.34); p.resizeCanvas(uk.w, uk.h); butir = null; perluBintang = true;
    };
    p.draw = function () {
      if (!kurva || mode !== "2d") return;
      if (perluBintang) siapkanBintang();
      var R = jari(), cx = uk.w / 2, cy = uk.h / 2, c = F.warnaTampilan(S.Teff), ctx = p.drawingContext;
      p.background(4, 6, 15);
      p.noStroke();
      latar.forEach(function (s) { p.fill(255, 255, 255, 50 + 110 * s[2]); p.circle(s[0] * uk.w, s[1] * uk.h, 0.4 + 1.3 * s[2] * s[2]); });
      // korona dan cahaya
      var g = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 2.1);
      g.addColorStop(0, "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ",0.32)");
      g.addColorStop(0.35, "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + ",0.08)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 2.1, 0, 7); ctx.fill();
      p.image(bintang, cx - bintang.width / 2, cy - bintang.height / 2, bintang.width, bintang.height);
      // lintasan dan kontak
      var yb = cy - S.b * R;
      p.stroke(92, 200, 255, 110); p.strokeWeight(1); ctx.setLineDash([5, 7]); p.line(0, yb, uk.w, yb); ctx.setLineDash([]);
      p.textFont("Inter"); p.textSize(App.hurufKanvas());
      [[1 + S.k, "I", "IV"], [1 - S.k, "II", "III"]].forEach(function (k) {
        var a = k[0] * k[0] - S.b * S.b; if (a <= 0) return;
        var x = Math.sqrt(a) * R;
        p.stroke(W.kontak); p.line(cx - x, yb - 7, cx - x, yb + 7); p.line(cx + x, yb - 7, cx + x, yb + 7);
        p.noStroke(); p.fill(W.kontak); p.textAlign(p.CENTER, p.BOTTOM); p.text(k[1], cx - x, yb - 9); p.text(k[2], cx + x, yb - 9);
      });
      if (S.b > 0.08) {
        p.stroke(255, 255, 255, 80); p.line(cx, cy, cx, yb);
        p.noStroke(); p.fill(255, 255, 255, 170); p.textAlign(p.LEFT, p.CENTER); p.text("b = " + App.fmt(S.b, 2), cx + 6, (cy + yb) / 2);
      }
      // planet: bayangan gelap dengan tepi atmosfer
      var pos = F.jarakProyeksi(2 * Math.PI * (anim.tJam / 24) / S.P, S.aR, S.b);
      var px = cx + pos.x * R, py = cy - pos.y * R, rp = Math.max(1.8, S.k * R);
      if (rp < 4) { p.noFill(); p.stroke(92, 200, 255, 150); p.strokeWeight(1); p.circle(px, py, 18); }
      ctx.shadowColor = "rgba(120,200,255,0.9)"; ctx.shadowBlur = Math.max(4, rp * 0.5);
      p.noStroke(); p.fill(6, 8, 18); p.circle(px, py, 2 * rp); ctx.shadowBlur = 0;
      p.noFill(); p.stroke(120, 200, 255, 140); p.strokeWeight(Math.max(1, rp * 0.08)); p.circle(px, py, 2 * rp + 1);
      var f = pos.depan ? F.fluks(pos.z, S.k, S.u1, S.u2, 150) : 1;
      document.getElementById("info-waktu").textContent = "t = " + (anim.tJam >= 0 ? "+" : "") + App.fmt(anim.tJam, 2) + " jam · F = " + App.fmt(f, 6);
    };
    App.dengar(function () { perluBintang = true; });
  });

  // ---------- Orbit 3D (WebGL) ----------
  var p3 = new p5(function (p) {
    var uk, latar = [], sudahKamera = false;
    function skala() { return Math.min(S.aR, 7) / S.aR; }
    function kameraAwal(dariBumi) {
      var d = Math.max(600, Math.min(S.aR, 7) * 60 * 3.3);
      if (dariBumi) p.camera(0, 0, d, 0, 0, 0, 0, 1, 0);
      else p.camera(d * 0.62, -d * 0.42, d * 0.72, 0, 0, 0, 0, 1, 0);
    }
    App.kamera3D = kameraAwal;
    p.setup = function () {
      uk = App.ukuranWadah("kanvas-langit", 0.56, 520, 0.34);
      p.createCanvas(uk.w, uk.h, p.WEBGL).parent("kanvas-3d");
      var r = F.acak(9);
      for (var i = 0; i < 400; i++) {
        var th = 2 * Math.PI * r.u(), ph = Math.acos(2 * r.u() - 1), d = 1800;
        latar.push([d * Math.sin(ph) * Math.cos(th), d * Math.sin(ph) * Math.sin(th), d * Math.cos(ph), r.u()]);
      }
      p.noLoop();
    };
    p.windowResized = function () { if (mode === "3d") { uk = App.ukuranWadah("kanvas-langit", 0.56, 520, 0.34); p.resizeCanvas(uk.w, uk.h); } };
    p.draw = function () {
      if (mode !== "3d" || !kurva) return;
      if (!sudahKamera) { kameraAwal(false); sudahKamera = true; }
      p.background(4, 6, 15);
      p.orbitControl(1.5, 1.5, 0.15);
      var R = 60, s = skala(), c = F.warnaTampilan(S.Teff), i = Math.acos(Math.min(1, S.b / S.aR));
      // latar bintang
      p.stroke(255, 255, 255, 150); p.strokeWeight(1.5);
      p.beginShape(p.POINTS); latar.forEach(function (q) { p.vertex(q[0], q[1], q[2]); }); p.endShape();
      // bidang langit (tegak lurus garis pandang) dan garis pandang ke Bumi
      p.push(); p.noFill(); p.stroke(130, 150, 220, 60); p.strokeWeight(1);
      var L = R * 2.2; p.beginShape(); p.vertex(-L, -L, 0); p.vertex(L, -L, 0); p.vertex(L, L, 0); p.vertex(-L, L, 0); p.endShape(p.CLOSE); p.pop();
      var zB = Math.min(S.aR, 7) * R * 1.7 + 120;
      p.stroke(92, 200, 255, 160); p.strokeWeight(1.5); p.line(0, 0, R, 0, 0, zB);
      p.push(); p.translate(0, 0, zB); p.noStroke(); p.fill(92, 200, 255); p.sphere(7, 12, 8); p.pop();
      // orbit
      var a = S.aR * R * s;
      p.noFill(); p.stroke(255, 211, 138, 150); p.strokeWeight(1.4); p.beginShape();
      for (var j = 0; j <= 120; j++) {
        var f = 2 * Math.PI * j / 120;
        p.vertex(a * Math.sin(f), -a * Math.cos(i) * Math.cos(f), a * Math.sin(i) * Math.cos(f));
      }
      p.endShape();
      // bintang
      p.noStroke(); p.push(); p.emissiveMaterial(c[0], c[1], c[2]); p.fill(c[0], c[1], c[2]); p.sphere(R, 40, 28); p.pop();
      p.push(); p.blendMode(p.ADD); p.noStroke();
      [[1.12, 0.22], [1.3, 0.12], [1.6, 0.06], [2.1, 0.03]].forEach(function (g) { p.fill(c[0] * g[1], c[1] * g[1], c[2] * g[1]); p.sphere(R * g[0], 32, 20); });
      p.blendMode(p.BLEND); p.pop();
      // planet diterangi bintang
      if (anim.jalan) anim.f3 = (anim.f3 || 0) + (p.deltaTime / 1000) * anim.kecepatan * 0.5;
      var fase3 = anim.f3 || 0;
      p.ambientLight(25, 28, 40); p.pointLight(c[0], c[1], c[2], 0, 0, 0);
      p.push(); p.translate(a * Math.sin(fase3), -a * Math.cos(i) * Math.cos(fase3), a * Math.sin(i) * Math.cos(fase3));
      p.ambientMaterial(170, 190, 230); p.specularMaterial(60); p.shininess(8);
      p.sphere(Math.max(3, S.k * R * (s < 1 ? 1.6 : 1)), 24, 16); p.pop();
    };
  });

  // ---------- Kurva cahaya ----------
  new p5(function (p) {
    var uk;
    p.setup = function () { uk = App.ukuranWadah("kanvas-kurva", 0.5, 470, 0.29); p.createCanvas(uk.w, uk.h).parent("kanvas-kurva"); App.kanvasKurva = p; };
    p.windowResized = function () { uk = App.ukuranWadah("kanvas-kurva", 0.5, 470, 0.29); p.resizeCanvas(uk.w, uk.h); };
    p.draw = function () {
      if (!kurva || App.tabAktif() !== "simulator") return;
      var h = kurva.setengahJam, daftar = [];
      if (anim.jalan) { anim.tJam += (p.deltaTime / 1000) * anim.kecepatan * (2 * h / 7); if (anim.tJam > h) anim.tJam = -h; }
      if (pembanding) daftar.push({ t: pembanding.t, f: pembanding.f, warna: W.banding, putus: true, tebal: 1.6, label: "pembanding" });
      var utama = { t: kurva.t, f: kurva.f, warna: W.kurva, label: "model", cahaya: true };
      daftar.push(utama);
      var o = obs && !obs.kosong ? obs : null;
      // Dengan pembanding, sumbu memakai gabungan kedua kurva agar skala tetap dan perubahan kurva model terlihat
      var hs = pembanding ? Math.max(h, pembanding.setengahJam || h) : h;
      var sk = App.gambarKurva(p, uk.w, uk.h, daftar, { tmin: -hs, tmax: hs, skalaDari: pembanding ? [utama, pembanding] : utama,
        kontak: { T14: kurva.d.T14 * 24, T23: kurva.d.T23 * 24 }, titik: o, bin: o && o.bin, residu: o ? function (t) { return F.fluksPadaJam(t, S, 150); } : null,
        labelBin: o ? "data dibin ±1σ (" + o.nTr + " transit)" : "" });
      if (!sk) return;
      if (obs && obs.kosong) { p.noStroke(); p.fill(W.peringatan); p.textAlign(p.LEFT, p.TOP); p.text("Tidak ada transit selama masa pengamatan", 72, 32); }
      var f = F.fluksPadaJam(anim.tJam, S, 150);
      p.noStroke(); p.fill(W.penanda); p.drawingContext.shadowColor = W.penanda; p.drawingContext.shadowBlur = 12;
      p.circle(sk.X(anim.tJam), sk.Y(f), 10); p.drawingContext.shadowBlur = 0;
    };
  });

  // ---------- Kontrol ----------
  App.dengar(function () { hitungKurva(); });
  var tbl = document.getElementById("tbl-jalan");
  tbl.onclick = function () { anim.jalan = !anim.jalan; tbl.textContent = anim.jalan ? "❚❚" : "▶"; tbl.setAttribute("aria-label", anim.jalan ? "Jeda animasi" : "Jalankan animasi"); };
  App.jedaJalan = function () { tbl.click(); };
  document.getElementById("kecepatan").oninput = function (e) { anim.kecepatan = +e.target.value; };
  document.getElementById("tbl-bekukan").onclick = function () { pembanding = { t: kurva.t.slice(), f: kurva.f.slice(), setengahJam: kurva.setengahJam }; App.toast("Kurva disimpan sebagai pembanding"); };
  App.hapusPembanding = function () { pembanding = null; };
  document.getElementById("tbl-hapus-banding").onclick = App.hapusPembanding;
  document.getElementById("tbl-acak").onclick = function () { bijiObs = (bijiObs * 7919 + 13) % 100003; hitungKurva(); };
  function aturMode(m) {
    mode = m;
    document.getElementById("mode-2d").classList.toggle("aktif", m === "2d");
    document.getElementById("mode-3d").classList.toggle("aktif", m === "3d");
    document.getElementById("kanvas-langit").hidden = m !== "2d";
    document.getElementById("kanvas-3d").hidden = m !== "3d";
    document.getElementById("tbl-reset-kamera").hidden = m !== "3d";
    if (m === "3d") { p3.windowResized(); p3.loop(); } else { p3.noLoop(); }
    window.dispatchEvent(new Event("resize"));
    teks3D();
  }
  function teks3D() {
    var cat = document.getElementById("catatan-3d");
    cat.textContent = "Seret untuk memutar, gulir atau cubit untuk zoom. Titik biru = arah Bumi; persegi = bidang langit." + (S.aR > 7 ? " Jarak orbit dipadatkan agar muat (a/R⋆ = " + App.fmt(S.aR, 1) + "); inklinasi tetap sebenarnya." : "");
  }
  document.getElementById("mode-2d").onclick = function () { aturMode("2d"); };
  document.getElementById("mode-3d").onclick = function () { aturMode("3d"); };
  document.getElementById("tbl-reset-kamera").onclick = function () { App.kamera3D(true); };
  App.dengar(function () { if (mode === "3d") teks3D(); });
})();
