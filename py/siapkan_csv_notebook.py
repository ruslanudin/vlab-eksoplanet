# siapkan_csv_notebook.py — membuat data/koi_peta.csv dan data/koi_kandidat_ml.csv untuk notebook Colab.
# Sumber sama dengan js/data_koi.js (py/siapkan_peta_koi.py), tetapi skor disimpan dengan presisi penuh
# supaya jumlah grey zone di notebook sama persis dengan Bab 4 (612 kandidat).
# Pakai: python py/siapkan_csv_notebook.py <TAP.csv> <folder keluaran_bab4> <folder data keluaran>
import sys, os
import numpy as np, pandas as pd

def main(tap, kel, out):
    d = pd.read_csv(tap, comment="#")
    d = d[d.koi_disposition.isin(["CONFIRMED", "FALSE POSITIVE", "CANDIDATE"])].reset_index(drop=True)
    kol = ["kepoi_name", "kepler_name", "koi_disposition", "koi_period", "koi_prad", "koi_ror", "koi_impact", "koi_dor",
           "koi_ldm_coeff1", "koi_ldm_coeff2", "koi_steff", "koi_slogg", "koi_srad", "koi_model_snr", "koi_depth", "koi_duration", "koi_teq"]
    d[kol].to_csv(os.path.join(out, "koi_peta.csv"), index=False, float_format="%.8g")
    s = pd.read_csv(f"{kel}/RM3_skor_kandidat_kanonik.csv")
    l = pd.read_csv(f"{kel}/RM3_kandidat_lengkap.csv")
    z, zr = np.load(f"{kel}/shap_kandidat_XGB.npz"), np.load(f"{kel}/shap_kandidat_RF.npz")
    C = np.load(f"{kel}/kontribusi_LR_kandidat.npy")
    fitur = [str(f) for f in z["fitur"]]
    assert (s.kepoi_name.values == l.kepoi_name.values).all() and list(zr["fitur"]) == fitur
    k = pd.DataFrame({"kepoi_name": s.kepoi_name})
    for m in ["RF", "XGB", "LR", "SVM"]:
        k["skor_" + m] = s[m + "|W1"].round(6)
    k["V"] = l.V; k["kelompok"] = l.kelompok
    for f in fitur:
        k[f] = l[f]
    for awal, M in [("shapXGB_", z["phi"]), ("shapRF_", zr["phi"]), ("kontribusiLR_", C)]:
        for j, f in enumerate(fitur):
            k[awal + f] = np.round(np.asarray(M[:, j], dtype=float), 6)
    # pemeriksaan: V dari skor presisi penuh harus sama dengan kolom V Bab 4
    V = sum((s[m + "|W1"] >= 0.5).astype(int) for m in ["RF", "XGB", "LR", "SVM"])
    assert (V.values == l.V.values).all()
    k.to_csv(os.path.join(out, "koi_kandidat_ml.csv"), index=False, float_format="%.8g")
    print(len(d), "KOI;", len(k), "kandidat; grey =", int((k.kelompok == "grey").sum()))

if __name__ == "__main__":
    main(*sys.argv[1:4])
