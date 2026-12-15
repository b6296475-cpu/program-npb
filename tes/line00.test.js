"use strict";
/* LINE00 (processLine00): data kecil, hasil dihitung tangan dari aturan modul line00 v7. */
module.exports = async function (T) {
  const U = T.U, eq = U.eq, { CP } = T.M.muatCp(T.html);
  const baris = t => String(t).split("\r\n").slice(0, -1);
  const mk = (name, text) => ({ name, text });

  const minor = mk("Minor.csv", [
    "PLU,PLANOGRAM,TYPE_RAK,FRACTION,MINOR_TOKO",
    "10000001,05.01.01,TDKPICK,1,2",
    "10000002,05.01.02,PICK,6,",
    "10000003,05.01.03,tdkpick,12,3",
    "10000004,05.01.04,TDKPICK,,",
    "10000008,05.01.08,TDKPICK,2,5"].join("\n"));
  const lpp = mk("Lpp.csv", [
    "PLU,DESC2,PTAG,QTY_LPP",
    "10000001,BARANG SATU,,10",
    "10000002,BARANG DUA,,5",
    "10000003,BARANG TIGA,R,7",
    "10000004,BARANG EMPAT,,0",
    "10000005,BARANG LIMA,,4",
    "10000001,DUPLIKAT SATU,,3",
    "10000006,BARANG ENAM,,2",
    "10000008,BARANG DELAPAN,,9"].join("\n"));
  const hrg = mk("hrgbeli.csv", [
    "PRDCD,KDSB,FRAC",
    "10000001,K1,1", "10000002,K2,6", "10000003,K3,12", "10000004,K4,8", "10000005,K5,24", "10000008,K8,2"].join("\n"));
  const pluline00Text = "plu\n10000008\n";
  const ketpluText = "PLU,KETERANGAN\n10000001,PROMO\n";
  const logs = [];
  const env = (over) => Object.assign({ minor, lpp, hrgbeli: hrg, pluline00Text, ketpluText, tanggal: new Date(2026, 11, 5, 12), log: m => logs.push(m), progress: () => {} }, over || {});

  U.judul("A. Hasil LINE00 (8 baris LPP -> prodmast 8, prd05 7, line00 2)");
  const r = await CP.processLine00(env());
  eq("hitungan", [r.jumlah_baris_prodmast, r.prddd_baris, r.jumlah_plu_unik_lpp, r.baris_akhir], [8, 7, 7, 2]);
  eq("lokasi/kdsb/frac/minor_toko cocok & tidak (dihitung per baris LPP)",
    [r.lokasi_cocok, r.lokasi_tidak, r.kdsb_cocok, r.kdsb_tidak, r.frac_cocok, r.frac_tidak, r.minor_toko_cocok, r.minor_toko_tidak], [6, 2, 7, 1, 7, 1, 4, 4]);
  eq("filter line00: type!=TDKPICK 3, qty<=0 1, ptag R/N/F 1, pluline00 1", [r.type_hapus, r.qty_hapus, r.ptag_hapus, r.plu_dihapus], [3, 1, 1, 1]);
  eq("keterangan dari ketplu", [r.ket_cocok, r.ket_tidak], [2, 0]);
  eq("nama file prdDD & folder bulan", [r.prddd_filename, r.prddd_folder_name], ["prd05.csv", "2612"]);
  eq("prodmast.csv (semua baris LPP, urut LPP)", baris(r.files["prodmast.csv"]), [
    "plu,diskripsi,lokasi,type,kdsb,ptag,qty_lpp",
    "10000001,BARANG SATU,05.01.01,TDKPICK,K1,,10",
    "10000002,BARANG DUA,05.01.02,PICK,K2,,5",
    "10000003,BARANG TIGA,05.01.03,tdkpick,K3,R,7",
    "10000004,BARANG EMPAT,05.01.04,TDKPICK,K4,,0",
    "10000005,BARANG LIMA,,,K5,,4",
    "10000001,DUPLIKAT SATU,05.01.01,TDKPICK,K1,,3",
    "10000006,BARANG ENAM,,,,,2",
    "10000008,BARANG DELAPAN,05.01.08,TDKPICK,K8,,9"]);
  eq("prd05.csv (PLU unik pertama + frac + minor_toko)", baris(r.files["prd05.csv"]), [
    "plu,diskripsi,lokasi,type,kdsb,ptag,frac,minor_toko,qty_lpp",
    "10000001,BARANG SATU,05.01.01,TDKPICK,K1,,1,2,10",
    "10000002,BARANG DUA,05.01.02,PICK,K2,,6,,5",
    "10000003,BARANG TIGA,05.01.03,tdkpick,K3,R,12,3,7",
    "10000004,BARANG EMPAT,05.01.04,TDKPICK,K4,,8,,0",
    "10000005,BARANG LIMA,,,K5,,24,,4",
    "10000006,BARANG ENAM,,,,,,,2",
    "10000008,BARANG DELAPAN,05.01.08,TDKPICK,K8,,2,5,9"]);
  eq("line00.csv (hanya TDKPICK, qty>0, ptag bukan R/N/F, bukan pluline00)", baris(r.files["line00.csv"]), [
    "plu,diskripsi,lokasi,type,kdsb,ptag,qty_lpp,keterangan",
    "10000001,BARANG SATU,05.01.01,TDKPICK,K1,,10,PROMO",
    "10000001,DUPLIKAT SATU,05.01.01,TDKPICK,K1,,3,PROMO"]);
  eq("salinan ke folder bulan sama dengan prd05.csv", r.files["copy_2612_prd05.csv"], r.files["prd05.csv"]);
  eq("saveOutputs menerima 4 file (prodmast, prd05, line00, salinan YYMM)", (CP.__tersimpan || []).map(f => f.name), ["prodmast.csv", "prd05.csv", "line00.csv", "2612_prd05.csv"]);

  U.judul("B. Penormalan PLU & nilai khusus");
  const r2 = await CP.processLine00(env({
    lpp: mk("Lpp.csv", "PLU,DESC2,PTAG,QTY_LPP\n0010000001,NOL DEPAN,,6\n10000001,SAMA,,2\n"),
    pluline00Text: null, ketpluText: null }));
  eq("PLU '0010000001' dan '10000001' dianggap sama (prd05 satu baris), tampil apa adanya dari LPP", baris(r2.files["prd05.csv"]).slice(1), ["0010000001,NOL DEPAN,05.01.01,TDKPICK,K1,,1,2,6"]);
  eq("tanpa ketplu: keterangan kosong, 2 baris tetap lolos filter", baris(r2.files["line00.csv"]).slice(1), ["0010000001,NOL DEPAN,05.01.01,TDKPICK,K1,,6,", "10000001,SAMA,05.01.01,TDKPICK,K1,,2,"]);
  const g = await CP.processLine00(env({ lpp: mk("Lpp.csv", "PLU,DESC2,PTAG,G034,G139,G251\n10000001,A,,3,4,5\n"), pluline00Text: null, ketpluText: null }));
  eq("QTY LPP kosong -> jumlah G034+G139+G251", baris(g.files["line00.csv"])[1], "10000001,A,05.01.01,TDKPICK,K1,,12,");

  U.judul("C. Kolom wajib hilang -> berhenti dengan pesan jelas; kolom opsional -> peringatan di log");
  await U.lemparAsync("Lpp.csv tanpa kolom PLU", () => CP.processLine00(env({ lpp: mk("Lpp.csv", "KODE_X,DESC2\n1,a\n") })), /Lpp\.csv kekurangan kolom wajib: PLU/);
  await U.lemparAsync("Minor.csv tanpa TYPE_RAK", () => CP.processLine00(env({ minor: mk("Minor.csv", "PLU,PLANOGRAM\n10000001,x\n") })), /Minor\.csv kekurangan kolom wajib: TYPE_RAK/);
  await U.lemparAsync("hrgbeli.csv tanpa KDSB", () => CP.processLine00(env({ hrgbeli: mk("hrgbeli.csv", "PRDCD,FRAC\n10000001,1\n") })), /hrgbeli\.csv kekurangan kolom wajib: KDSB/);
  await U.lemparAsync("Lpp.csv kosong (hanya header)", () => CP.processLine00(env({ lpp: mk("Lpp.csv", "PLU,DESC2\n") })), /Lpp\.csv kosong/);
  logs.length = 0;
  await CP.processLine00(env({ minor: mk("Minor.csv", "PLU,PLANOGRAM,TYPE_RAK\n10000001,05.01.01,TDKPICK\n") }));
  U.benar("Minor.csv tanpa MINOR_TOKO & FRACTION -> peringatan di log", logs.some(l => /\[PERINGATAN\] Kolom MINOR_TOKO tidak ditemukan/.test(l)));
  logs.length = 0;
  await CP.processLine00(env({ lpp: mk("Lpp.csv", "PLU,DESC2\n10000001,A\n") }));
  U.benar("Lpp.csv tanpa kolom QTY -> peringatan qty_lpp 0", logs.some(l => /\[PERINGATAN\] Kolom QTY LPP tidak ditemukan/.test(l)));
};
