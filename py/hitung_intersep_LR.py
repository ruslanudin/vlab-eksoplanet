# hitung_intersep_LR.py — menghitung intersep regresi logistik kanonik (K10, W1) Bab 4.
# Kontribusi c_j = beta_j z_j sudah tersimpan di keluaran_bab4/kontribusi_LR_kandidat.npy,
# tetapi intersepnya (nilai dasar log-odds) tidak. Skrip ini melatih ulang model yang sama
# (utilitas_koi.buat_model("LR", berbobot=True)) pada seluruh data berlabel, memeriksa bahwa
# koefisiennya identik dengan RM3_kesesuaian_tanda.csv, lalu menyimpan intersep ke data/intersep_LR.json.
# Pakai: python hitung_intersep_LR.py <folder Analisis_Data>
import sys, os, json
import numpy as np, pandas as pd

def main(folder):
    sys.path.insert(0, folder)
    import utilitas_koi as U
    lab, kan, _ = U.muat_data()
    y = lab["y"].values; F = U.K10
    n1 = int(y.sum()); n0 = len(y) - n1
    lr = U.buat_model("LR", True, n0, n1).fit(lab[F].values, y)
    beta, b0 = lr[-1].coef_[0], float(lr[-1].intercept_[0])
    t = pd.read_csv(os.path.join(U.KELUARAN, "RM3_kesesuaian_tanda.csv")).set_index("fitur")
    sel_beta = max(abs(beta[j] - t.loc[f, "beta"]) for j, f in enumerate(F))
    C = np.load(os.path.join(U.KELUARAN, "kontribusi_LR_kandidat.npy"))
    sel_logit = float(np.abs(b0 + C.sum(1) - lr.decision_function(kan[F].values)).max())
    assert sel_beta < 1e-9 and sel_logit < 1e-9, (sel_beta, sel_logit)
    keluar = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "intersep_LR.json")
    json.dump({"intersep": b0, "fitur": F, "beta": [float(b) for b in beta],
               "cek": {"selisih_beta_maks": sel_beta, "selisih_logit_maks": sel_logit},
               "sumber": "LR kanonik K10 W1 Bab 4 (04_grey_zone_RM3.py, langkah 8), dilatih ulang identik"},
              open(keluar, "w", encoding="utf-8"), indent=1)
    print("intersep", b0, "selisih beta", sel_beta, "selisih logit", sel_logit)

if __name__ == "__main__":
    main(sys.argv[1])
