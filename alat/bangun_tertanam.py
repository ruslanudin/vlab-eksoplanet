# bangun_tertanam.py — menyatukan data/koi_contoh.json dan py/transit.py ke js/data_tertanam.js,
# supaya aplikasi tetap jalan saat index.html dibuka langsung dari file (tanpa server).
# Jalankan dari folder aplikasi:  python alat/bangun_tertanam.py
import json, pathlib
akar = pathlib.Path(__file__).resolve().parent.parent
koi = json.loads((akar / "data" / "koi_contoh.json").read_text(encoding="utf-8"))
py = (akar / "py" / "transit.py").read_text(encoding="utf-8")
isi = "/* DIBUAT OTOMATIS oleh alat/bangun_tertanam.py — jangan diubah langsung. */\nwindow.DATA_TERTANAM = " + \
      json.dumps({"koi": koi, "transit_py": py}, ensure_ascii=False) + ";\n"
(akar / "js" / "data_tertanam.js").write_text(isi, encoding="utf-8")
print("js/data_tertanam.js:", len(isi), "byte")
