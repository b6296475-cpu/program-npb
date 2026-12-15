"use strict";
/* Alat BANDING dengan hasil FoxPro: DBF ditulis oleh tes ini (struktur asli HASIL\*.DBF), lalu dibanding
   dengan keluaran aplikasi. Harus: 0 selisih bila sama; selisih/urutan/baris hilang/kolom hilang TERDETEKSI. */
const { STRUKTUR, tulisDbf } = require("../lib/dbfwriter.js");

module.exports = async function (T) {
  const U = T.U, eq = U.eq, E = T.M.muatExpdate(T.html), K = T.M.muatKkso(T.html);

  /* data uji sama dengan expdate.test.js (ringkas): cukup beberapa laporan terisi */
  const H17 = "LINE,RAK,SHELF,CELL,SUBCELL,PLU,NAMA,IP_DPD,ID_DPD,QTY_IN_STORAGE,QTY_MAX_PER_PALLET,%_STORAGE,FRAC,UNIT,TGL_EXP,TAG,MINOR";
  const out = E.expRun({
    tanggal: "01/01/2026",
    lpp: "DIVISI,DEPT,KATEGORI,PLU,DESC2,PTAG,QTY_LPP\nD,D,K,10000001,A,,10\nD,D,K,10000002,B,,5\nD,D,K,10000003,C,,8",
    umur: "PLU,D,UMUR,B,TURUN\n10000001,A,12 BULAN,9 BULAN,1 BULAN\n10000002,B,6 BULAN,4 BULAN,1 BULAN\n10000003,C,180 HARI,1,30 HARI",
    storage: [H17, "01,05,3,01,1,10000001,BARANG SATU,,,100,0,,,,01/01/2027,,", "01,05,3,02,1,10000002,BARANG DUA,,,40,0,,,,01/02/2026,,",
      "02,01,1,01,1,10000003,BARANG TIGA,,,30,0,,,,15/12/2025,,", "02,01,2,01,1,10000003,BARANG TIGA,,,12,0,,,,01/10/2026,,"].join("\n"),
    disp: "LINE,RAK,SHELF,CELL,SUBCELL,PLU,NAMA,IP,ID,QTY,FRAC,UNIT,TGL_EXP\n05,01,2,001,01,10000002,BARANG DUA,,,6,PCS,,01/03/2026",
    masterdc: [{ PRDCD: "10000001", KDSB: "A", FRAC: 10, CAT_COD: "11111" }, { PRDCD: "10000002", KDSB: "B", FRAC: 4, CAT_COD: "11111" }, { PRDCD: "10000003", KDSB: "C", FRAC: 6, CAT_COD: "11111" }],
    pspq: [["01", "01"], ["02", "01"], ["05", "13"]], rm: "10000002\n10000003\n", fokus: "10000002\n"
  });
  const R = out.reports;
  const NAMA = Object.keys(R);
  const dbf = (nm, rows, struktur) => K.parseDbf(tulisDbf(struktur || STRUKTUR[nm], R[nm].header, rows || R[nm].rows));
  const salin = nm => R[nm].rows.map(r => r.slice());

  U.judul("A. DBF buatan tes dibaca benar (format DBF valid)");
  const d0 = dbf("EXPSTORAGE");
  eq("jumlah rekaman & nama kolom", [d0.records.length, d0.fields.map(f => f.name).join(",")], [R.EXPSTORAGE.count, R.EXPSTORAGE.header.join(",")]);
  eq("tipe field N/D/C terbaca", [d0.fields[3].type, d0.fields[6].type, d0.fields[0].type], ["N", "D", "C"]);
  eq("nilai tanggal DBF = YYYYMMDD", d0.records[0].EXP_DATE, "20270101");
  U.benar("laporan EXPSTORAGE tidak kosong (data uji berguna)", R.EXPSTORAGE.count >= 3);

  U.judul("B. Identik -> SAMA (8 laporan)");
  NAMA.forEach(nm => {
    const c = E.compareDbf(R[nm], dbf(nm));
    eq(nm + ": SAMA, " + R[nm].count + " baris, 0 beda", [c.status, c.nApp, c.nDbf, c.rowsDiff, c.nOnlyApp, c.nOnlyDbf], ["SAMA", R[nm].count, R[nm].count, 0, 0, 0]);
  });

  U.judul("C. Selisih TERDETEKSI dan ditunjuk tepat (sel, kolom, kunci)");
  let rows = salin("EXPSTORAGE"); rows[1][7] = "1.04";             /* ED_STORAGE */
  let c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("angka beda 1.03 vs 1.04", [c.status, c.rowsDiff, c.colDiff, c.diffs[0].baris, c.diffs[0].kunci, c.diffs[0].kolom, c.diffs[0].app, c.diffs[0].foxpro],
    ["BEDA", 1, { ED_STORAGE: 1 }, 2, R.EXPSTORAGE.rows[1][0], "ED_STORAGE", "1.03", "1.04"]);
  rows = salin("EXPSTORAGE"); rows[2][10] = "Normal";                /* KETERANGAN */
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("teks beda (KETERANGAN)", [c.status, Object.keys(c.colDiff)], ["BEDA", ["KETERANGAN"]]);
  rows = salin("EXPSTORAGE"); rows[0][6] = "02/01/2027";             /* EXP_DATE */
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("tanggal beda (EXP_DATE)", [c.status, c.diffs[0].app, c.diffs[0].foxpro], ["BEDA", "20270101", "20270102"]);
  rows = salin("EXPSTORAGE"); rows[3][6] = "";                        /* tanggal kosong di FoxPro */
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("tanggal kosong di FoxPro, ada di aplikasi -> beda", [c.status, c.diffs[0].foxpro], ["BEDA", ""]);

  U.judul("D. Urutan beda saja / baris kurang / baris lebih / kolom beda");
  rows = salin("EXPSTORAGE"); const t = rows[0]; rows[0] = rows[1]; rows[1] = t;
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("dua baris tertukar -> BEDA URUTAN (isi sama)", [c.status, c.nOnlyApp, c.nOnlyDbf], ["BEDA URUTAN", 0, 0]);
  rows = salin("EXPSTORAGE"); rows.pop();
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("FoxPro kurang 1 baris -> 1 baris hanya di aplikasi", [c.status, c.nApp - c.nDbf, c.nOnlyApp, c.nOnlyDbf, c.onlyInApp[0].baris], ["BEDA", 1, 1, 0, R.EXPSTORAGE.count]);
  rows = salin("EXPSTORAGE"); rows.push(rows[0].slice()); rows[rows.length - 1][0] = "99999999";
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", rows));
  eq("FoxPro lebih 1 baris -> 1 baris hanya di FoxPro", [c.status, c.nOnlyApp, c.nOnlyDbf], ["BEDA", 0, 1]);
  const tanpaKdsb = STRUKTUR.EXPSTORAGE.filter(f => f[0] !== "KDSB");
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", null, tanpaKdsb));
  eq("kolom KDSB tidak ada di DBF -> BEDA + tercatat 'hanya di aplikasi'", [c.status, c.onlyApp], ["BEDA", ["KDSB"]]);
  const lebih = STRUKTUR.EXPSTORAGE.concat([["EXTRA", "C", 5, 0]]);
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", null, lebih));
  eq("kolom EXTRA hanya di DBF -> BEDA", [c.status, c.onlyDbf], ["BEDA", ["EXTRA"]]);

  U.judul("E. Perbedaan kecil yang HARUS diabaikan (bukan selisih nyata)");
  const lemah = STRUKTUR.EXPSTORAGE.map(f => f[0] === "NAMA" ? ["NAMA", "C", 80, 0] : f);   /* lebar field C beda: spasi kanan */
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", null, lemah));
  eq("spasi kanan teks diabaikan", c.status, "SAMA");
  const kecil = R.EXPSTORAGE.header.map(h => STRUKTUR.EXPSTORAGE.find(f => f[0] === h)).map(f => f[0] === "ED_STORAGE" ? ["ED_STORAGE", "N", 12, 4] : f);
  c = E.compareDbf(R.EXPSTORAGE, dbf("EXPSTORAGE", null, kecil));
  eq("angka 12.1700 (desimal field beda) = 12.17", c.status, "SAMA");

  U.judul("F. Resume (laporan zona)");
  rows = salin("REXPDATE"); rows[0][2] = String(Number(rows[0][2]) + 1);
  c = E.compareDbf(R.REXPDATE, dbf("REXPDATE", rows));
  eq("REXPDATE: satu hitungan beda terdeteksi", [c.status, c.diffs[0].kunci, c.diffs[0].kolom], ["BEDA", R.REXPDATE.rows[0][0], "MINUMUR"]);
};
