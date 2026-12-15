"use strict";
/* PERUBAHAN FRAC (processPerubahan "frac") + cek file hari-H (v1.66) untuk FRAC / KDSB / MINOR. */
module.exports = async function (T) {
  const U = T.U, eq = U.eq, { CP } = T.M.muatCp(T.html);
  const baris = t => String(t).split("\r\n").slice(0, -1);
  const H = "plu,diskripsi,lokasi,type,kdsb,ptag,frac,minor_toko,qty_lpp";

  /* sumber prdDD palsu: bulan -> { hari -> teks CSV } */
  function sumber(bulan, line00Text) {
    return {
      listMonth: async (_root, yymm) => {
        const b = bulan[yymm];
        if (!b) return { exists: false, files: {} };
        const files = {};
        Object.keys(b).forEach(d => { files[Number(d)] = { name: "prd" + String(d).padStart(2, "0") + ".csv", path: yymm + "\\prd" + d + ".csv", get: async () => b[d] }; });
        return { exists: true, files };
      },
      listFlat: async () => ({ exists: false, files: {} }),
      detectOldFolders: async () => [],
      dirExists: async (p) => !!bulan[String(p).split("\\").pop()],
      readLine00Ket: async () => (line00Text ? { "10000002": "KET LINE00" } : {})
    };
  }
  const env = (tgl, src, over) => Object.assign({ tanggal: tgl, source: src, log: m => logs.push(m), progress: () => {}, minorText: null }, over || {});
  const logs = [];

  const prd01 = [H, "10000001,BARANG A,L1,PICK,K,,1,,10", "10000002,BARANG B,L2,PICK,K,,1,,5", "10000003,BARANG C,L3,PICK,K,,6,,7", "10000004,BARANG D,L4,TDKPICK,K,,1,,3"].join("\n");
  const prd02 = [H, "10000001,BARANG A,L1,PICK,K,,1,,10", "10000002,BARANG B,L2,PICK,K,,1,,5", "10000003,BARANG C,L3,PICK,K,,6,,7", "10000004,BARANG D,L4,TDKPICK,K,,1,,3", "10000007,BARANG G,L7,PICK,K,,4,,2"].join("\n");
  const prd03 = [H, "10000001,BARANG A,L1,PICK,K,,1,,10", "10000002,BARANG B,L2,PICK,K,,6,,5", "10000003,BARANG C,L3,PICK,K,,6.0,,7", "10000004,BARANG D,L4,TDKPICK,K,,12,,3", "10000005,BARANG E,L5,PICK,K,,2,,8"].join("\n");
  const des3 = new Date(2026, 11, 3, 12);

  U.judul("A. FRAC 03/12/2026: H-1 = frac02, H = frac03");
  const r = await CP.processPerubahan("frac", env(des3, sumber({ "2612": { 1: prd01, 2: prd02, 3: prd03 } }, true)));
  eq("kolom hari", [r.h_col, r.prev_col, r.prev_in_prev_month], ["frac03", "frac02", false]);
  eq("PLU dari file TERAKHIR (5); sama 2 (A, C '6' = '6.0'); TDKPICK 1 (D); final 2", [r.plu_count, r.same_count, r.tdkpick_count, r.final_count], [5, 2, 1, 2]);
  eq("PLU hanya ada di prd02 (10000007) tidak ikut", baris(r.files["Perubahan Frac.csv"]).some(l => l.indexOf("10000007") === 0), false);
  /* CATATAN perilaku saat ini: FRAC mencari kolom DESKRIPSI/DESC2/DESC di file prdDD, sedangkan LINE00 menulis
     kolom 'diskripsi' -> deskripsi KOSONG kecuali ada Minor.csv / SUMBER (fallback). Tes ini mencatat perilaku itu. */
  eq("Perubahan Frac.csv: B berubah 1->6, E baru ('' -> 2); diskripsi kosong tanpa Minor.csv", baris(r.files["Perubahan Frac.csv"]), [
    "plu,diskripsi,lokasi,type,qty_lpp,frac02,frac03,keterangan",
    "10000002,,L2,PICK,5,1,6,Perubahan Frac",
    "10000005,,L5,PICK,8,,2,Perubahan Frac"]);
  const rm = await CP.processPerubahan("frac", env(des3, sumber({ "2612": { 1: prd01, 2: prd02, 3: prd03 } }), { minorText: "PLU,DESKRIPSI\n10000002,DESKRIPSI MINOR B\n10000005,DESKRIPSI MINOR E\n", minorName: "Minor.csv" }));
  eq("dengan Minor.csv: diskripsi diisi dari Minor.csv (fallback)", baris(rm.files["Perubahan Frac.csv"]).slice(1), [
    "10000002,DESKRIPSI MINOR B,L2,PICK,5,1,6,Perubahan Frac",
    "10000005,DESKRIPSI MINOR E,L5,PICK,8,,2,Perubahan Frac"]);
  const tbl = baris(r.files["frac.csv"]);
  eq("tabel frac.csv: kolom frac01..frac31 + keterangan dari line00.csv", [tbl[0].split(",").length, tbl[0].indexOf("frac01") > 0, tbl[2].split(",").pop()], [5 + 31 + 1, true, "KET LINE00"]);
  eq("nilai harian (first-wins): B frac01=1 frac02=1 frac03=6", ((tbl[2].split(",")).slice(5, 8)), ["1", "1", "6"]);
  eq("file yang dibaca 3", r.files_read, 3);

  U.judul("B. File hari-H tidak ada -> BERHENTI (bukan menandai semua PLU berubah)");
  const tanpaH = sumber({ "2612": { 1: prd01, 2: prd02 } });
  await U.lemparAsync("FRAC", () => CP.processPerubahan("frac", env(des3, tanpaH)), /File H \(tanggal proses\) tidak ditemukan.*prd01\.csv, prd02\.csv/s);
  await U.lemparAsync("KDSB", () => CP.processPerubahan("kdsb", env(des3, tanpaH)), /File H \(tanggal proses\) tidak ditemukan/);
  await U.lemparAsync("MINOR", () => CP.processPerubahan("minor", env(des3, tanpaH)), /File H \(tanggal proses\) tidak ditemukan/);
  await U.lemparAsync("folder bulan tidak ada", () => CP.processPerubahan("frac", env(des3, sumber({}))), /Folder sumber tidak ditemukan/);
  await U.lemparAsync("folder ada tapi kosong", () => CP.processPerubahan("frac", env(des3, sumber({ "2612": {} }))), /Tidak ada file prdDD\.csv/);

  U.judul("C. File H-1 tidak ada (hari sebelumnya bolong) -> tetap jalan, tapi ADA peringatan");
  logs.length = 0;
  const bolong = await CP.processPerubahan("frac", env(des3, sumber({ "2612": { 1: prd01, 3: prd03 } })));
  U.benar("peringatan H-1 hilang tercatat di log", logs.some(l => /\[PERINGATAN\] File H-1 \(prd02\.csv\) tidak ada/.test(l)));
  eq("hari 02 tercatat kosong", bolong.missing_days, ["02"]);

  U.judul("D. Tanggal 1: H-1 ada di folder BULAN SEBELUMNYA");
  const prev31 = [H, "10000002,BARANG B,L2,PICK,K,,1,,5", "10000005,BARANG E,L5,PICK,K,,2,,8"].join("\n");
  const cur01 = [H, "10000002,BARANG B,L2,PICK,K,,6,,5", "10000005,BARANG E,L5,PICK,K,,2,,8"].join("\n");
  const jan = await CP.processPerubahan("frac", env(new Date(2027, 0, 1, 12), sumber({ "2701": { 1: cur01 }, "2612": { 31: prev31 } })));
  eq("prev_in_prev_month, hanya B yang berubah", [jan.prev_in_prev_month, jan.final_count, baris(jan.files["Perubahan Frac.csv"])[1]], [true, 1, "10000002,,L2,PICK,5,1,6,Perubahan Frac"]);
  await U.lemparAsync("bulan sebelumnya tidak ada", () => CP.processPerubahan("frac", env(new Date(2027, 0, 1, 12), sumber({ "2701": { 1: cur01 } }))), /Folder h-1 tidak ditemukan/);
  await U.lemparAsync("file 31 bulan sebelumnya tidak ada", () => CP.processPerubahan("frac", env(new Date(2027, 0, 1, 12), sumber({ "2701": { 1: cur01 }, "2612": { 30: prev31 } }))), /File h-1 tidak ditemukan/);

  U.judul("E. File tanpa kolom frac");
  const tanpaFrac = ["plu,diskripsi,lokasi,type,qty_lpp", "10000001,A,L1,PICK,10"].join("\n");
  await U.lemparAsync("file terakhir tanpa kolom frac -> berhenti", () => CP.processPerubahan("frac", env(des3, sumber({ "2612": { 1: prd01, 2: prd02, 3: tanpaFrac } }))), /belum punya kolom frac/);

  U.judul("F. KDSB: H ada, ubah KDSB hari ini vs kemarin");
  const k2 = ["plu,diskripsi,ptag,lokasi,type,kdsb,minor_toko,frac,qty_lpp", "10000001,A,,L1,PICK,K1,2,1,10", "10000002,B,,L2,PICK,K2,2,1,5", "10000003,C,,L3,TDKPICK,K3,2,1,7"].join("\n");
  const k3 = ["plu,diskripsi,ptag,lokasi,type,kdsb,minor_toko,frac,qty_lpp", "10000001,A,,L1,PICK,K1,2,1,10", "10000002,B,,L2,PICK,K9,2,1,5", "10000003,C,,L3,TDKPICK,K8,2,1,7"].join("\n");
  const kd = await CP.processPerubahan("kdsb", env(des3, sumber({ "2612": { 2: k2, 3: k3 } })));
  eq("KDSB: hanya B (K2->K9) lolos; C berubah tapi TDKPICK", [kd.final_count, kd.tdkpick_count, baris(kd.files["Perubahan Kdsb.csv"])[1]], [1, 1, "10000002,B,,L2,PICK,5,K2,K9,Perubahan Kdsb"]);
};
