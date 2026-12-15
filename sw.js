/* sw.js — service worker: menyimpan aplikasi agar bisa dibuka offline. */
var VERSI = "labangkasa-v2.17.1-2026-12-14";
var CANGKANG = ["./", "index.html", "css/gaya.css", "vendor/p5.min.js", "js/fisika.js", "js/data_tertanam.js",
  "js/app.js", "js/sketsa.js", "js/analisis.js", "js/peta.js", "js/dapur.js", "js/pasang.js", "js/data_koi.js",
  "vendor/katex/katex.min.js", "vendor/katex/katex.min.css",
  "vendor/font/inter-latin-wght-normal.woff2", "vendor/font/inter-latin-ext-wght-normal.woff2",
  "vendor/font/jetbrains-mono-latin-400-normal.woff2", "vendor/font/jetbrains-mono-latin-500-normal.woff2",
  "manifest.json", "ikon/ikon-192.png", "ikon/ikon-512.png", "Toolkit_Transit_Colab.ipynb",
  "vendor/katex/fonts/KaTeX_AMS-Regular.woff2", "vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2", "vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2", "vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2", "vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2", "vendor/katex/fonts/KaTeX_Main-Bold.woff2", "vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2", "vendor/katex/fonts/KaTeX_Main-Italic.woff2", "vendor/katex/fonts/KaTeX_Main-Regular.woff2", "vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2", "vendor/katex/fonts/KaTeX_Math-Italic.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2", "vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2", "vendor/katex/fonts/KaTeX_Script-Regular.woff2", "vendor/katex/fonts/KaTeX_Size1-Regular.woff2", "vendor/katex/fonts/KaTeX_Size2-Regular.woff2", "vendor/katex/fonts/KaTeX_Size3-Regular.woff2", "vendor/katex/fonts/KaTeX_Size4-Regular.woff2", "vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2"];
var CDN_PYODIDE = "https://cdn.jsdelivr.net/pyodide/";

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(CANGKANG); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSI && k !== "pyodide-cache"; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var url = e.request.url;
  if (e.request.method !== "GET") return;
  // Pyodide: ambil dari cache dulu; jika belum ada, unduh lalu simpan (agar Dapur Python bisa offline).
  if (url.indexOf(CDN_PYODIDE) === 0) {
    e.respondWith(caches.open("pyodide-cache").then(function (c) {
      return c.match(e.request).then(function (r) {
        return r || fetch(e.request).then(function (res) { if (res.ok) c.put(e.request, res.clone()); return res; });
      });
    }));
    return;
  }
  if (new URL(url).origin !== self.location.origin) return;
  // Berkas aplikasi: cache dulu, perbarui di latar belakang.
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) {
    var jaringan = fetch(e.request).then(function (res) {
      if (res.ok) { var salinan = res.clone(); caches.open(VERSI).then(function (c) { c.put(e.request, salinan); }); }
      return res;
    }).catch(function () { return r; });
    return r || jaringan;
  }));
});
