"use strict";
/* EXPDATE: data kecil, SEMUA nilai dihitung tangan dari aturan expdate.prg (acuan 01/01/2026).
   Selisih hari: 01/01/2027=365, 01/03/2026=59, 01/02/2026=31, 15/12/2025=-17, 01/10/2026=273, 01/01/2028=730. */
module.exports = async function (T) {
  const U = T.U, E = T.M.muatExpdate(T.html), eq = U.eq;

  const lpp = [
    "DIVISI,DEPT,KATEGORI,PLU,DESC2,PTAG,QTY_LPP,QTY_PLANO,PUTPICK,SELISIH",
    "D,D,K,10000001,BARANG SATU,,10,0,0,0",
    "D,D,K,10000002,BARANG DUA,,5,0,0,0",
    "D,D,K,10000003,BARANG TIGA,,8,0,0,0",
    "D,D,K,10000004,LPP NOL,,0,0,0,0",
    "D,D,K,10000005,TANPA UMUR,,20,0,0,0",
    "D,D,K,10000006,TIGA BULAN,,7,0,0,0",
    "D,D,K,20000007,NON FOOD,,3,0,0,0",
    "D,D,K,10000008,FRAC NOL,,9,0,0,0"
  ].join("\n");
  const umur = [
    "PLU,DESKRIPSI,UMUR_PRODUK,BATAS_UMUR,TURUN_PAJANG,MULAI_RETUR,BATAS_AKHIR",
    "10000001,A,12 BULAN,9 BULAN,1 BULAN,0.5 BULAN,-0.5 BULAN",
    "10000002,B,6 BULAN,4 BULAN,1 BULAN,0.5 BULAN,-0.5 BULAN",
    "10000003,C,180 HARI,120 HARI,30 HARI,15 HARI,-15 HARI",
    "10000006,D,3 BULAN,2 BULAN,0 BULAN,0 BULAN,0 BULAN",
    "20000007,E,24 BULAN,18 BULAN,2 BULAN,1 BULAN,0 BULAN"
  ].join("\n");
  const H17 = "LINE,RAK,SHELF,CELL,SUBCELL,PLU,NAMA,IP_DPD,ID_DPD,QTY_IN_STORAGE,QTY_MAX_PER_PALLET,%_STORAGE,FRAC,UNIT,TGL_EXP,TAG,MINOR";
  const storage = [H17,
    "01,05,3,01,1,10000001,BARANG SATU,,,100,0,,,,01/01/2027,,",   // S1
    "01,05,3,02,1,10000002,BARANG DUA,,,40,0,,,,01/02/2026,,",     // S2
    "02,01,1,01,1,10000003,BARANG TIGA,,,30,0,,,,15/12/2025,,",    // S3
    "03,02,1,01,1,10000005,TANPA UMUR,,,20,0,,,,01/02/2026,,",     // S4
    "03,02,1,02,1,10000005,TANPA UMUR,,,5,0,,,,,,",                // S5 (tanggal kosong)
    "A1,01,1,01,1,10000001,BARANG SATU,,,1,0,,,,01/01/2027,,",     // S6 LT A1 -> dibuang
    "01,06,1,01,1,10000004,LPP NOL,,,9,0,,,,01/01/2027,,",         // S7 LPP 0 -> dibuang
    "05,01,1,01,1,10000006,TIGA BULAN,,,14,0,,,,01/01/2028,,",     // S8
    "02,01,2,01,1,10000003,BARANG TIGA,,,12,0,,,,01/10/2026,,",    // S9
    "01,07,1,01,1,10000008,FRAC NOL,,,5,0,,,,01/01/2027,,",        // S10 FRAC 0 -> dibuang
    "07,01,1,01,1,10000002,BARANG DUA,,,8,0,,,,01/02/2026,,"       // S11 LT 07 tak ada di PSPQ -> ZONA 00
  ].join("\n");
  const disp = [
    "LINE,RAK,SHELF,CELL,SUBCELL,PLU,NAMA,IP_DPD,ID_DPD,QTY,FRAC,UNIT,TGL_EXP,TAG,MINOR",
    "05,01,1,001,01,10000001,BARANG SATU,,,10,PCS,,01/01/2027,N,1",   // D1
    "05,01,2,001,01,10000002,BARANG DUA,,,6,PCS,,01/03/2026,N,1",     // D2
    "06,01,1,001,01,20000007,NON FOOD,,,3,PCS,,01/01/2027,N,1"        // D3 (CAT 2xxxx)
  ].join("\n");
  const masterdc = [
    { PRDCD: "10000001", KDSB: "A", FRAC: 10, CAT_COD: "11111" },
    { PRDCD: "10000002", KDSB: "B", FRAC: 4, CAT_COD: "11111" },
    { PRDCD: "10000003", KDSB: "C", FRAC: 6, CAT_COD: "10405" },
    { PRDCD: "10000005", KDSB: "D", FRAC: 5, CAT_COD: "11111" },
    { PRDCD: "10000006", KDSB: "E", FRAC: 7, CAT_COD: "11111" },
    { PRDCD: "20000007", KDSB: "F", FRAC: 3, CAT_COD: "20000" },
    { PRDCD: "10000008", KDSB: "G", FRAC: 0, CAT_COD: "11111" }
  ];
  const pspq = [["01", "01"], ["02", "01"], ["03", "02"], ["05", "13"], ["99", "NR"]];
  const inp = { tanggal: "01/01/2026", lpp, umur, storage, disp, masterdc, pspq, rm: "10000002\n10000003\n", fokus: "10000002\n" };

  U.judul("A. Jumlah baris tiap tahap");
  const out = E.expRun(inp);
  const st = out.stats;
  eq("SO/EXPE/STORA/DISX", [st.so, st.expe, st.stora, st.disp], [8, 5, 11, 3]);
  eq("ST gabungan 14 -> LPP>0: 13 -> FRAC<>0: 12 -> tanpa A1/B1: 11", [st.stRaw, st.stLpp, st.stMdc, st.st], [14, 13, 12, 11]);
  eq("jumlah zona (PSPQ uji: 01,02,13,NR)", st.zones, 4);
  eq("DISPLAY tidak FIFO dengan QST>0", st.tdkFifo, 1);

  U.judul("B. EXPSTORAGE (7 lokasi + S11) — tiap sel dihitung tangan");
  const R = out.reports;
  eq("header EXPSTORAGE", R.EXPSTORAGE.header, ["PRDCD", "NAMA", "LOKASI", "QTY", "KDSB", "CTN", "EXP_DATE", "ED_STORAGE", "UMUR_EXIST", "TPAJANG", "KETERANGAN", "PENJELASAN"]);
  eq("isi EXPSTORAGE", R.EXPSTORAGE.rows, [
    ["10000001", "BARANG SATU", "01.05.3 .01.1", "100", "A", "10.00", "01/01/2027", "12.17", "12.00", "1.00", "Normal", "Normal"],
    ["10000002", "BARANG DUA", "01.05.3 .02.1", "40", "B", "10.00", "01/02/2026", "1.03", "6.00", "1.00", "Mendekati Exp", "Masalah"],
    ["10000003", "BARANG TIGA", "02.01.1 .01.1", "30", "C", "5.00", "15/12/2025", "-0.57", "6.00", "1.00", "EXPIRED", "Masalah"],
    ["10000005", "TANPA UMUR", "03.02.1 .01.1", "20", "D", "4.00", "01/02/2026", "1.03", "0.00", "0.00", "Mendekati Exp", "Masalah"],
    ["10000005", "TANPA UMUR", "03.02.1 .02.1", "5", "D", "1.00", "", "0.00", "0.00", "0.00", "Tidak ada Umur Produck", "Normal"],
    ["10000006", "TIGA BULAN", "05.01.1 .01.1", "14", "E", "2.00", "01/01/2028", "24.33", "3.00", "0.00", "Tidak Wajar", "Masalah"],
    ["10000003", "BARANG TIGA", "02.01.2 .01.1", "12", "C", "2.00", "01/10/2026", "9.10", "6.00", "1.00", "Di atas Umur Produck", "Normal"],
    ["10000002", "BARANG DUA", "07.01.1 .01.1", "8", "B", "2.00", "01/02/2026", "1.03", "6.00", "1.00", "Mendekati Exp", "Masalah"]
  ]);

  U.judul("C. EXPDISPLAY (hanya DISPLAY kategori 1xxxx)");
  eq("isi EXPDISPLAY", R.EXPDISPLAY.rows, [
    ["10000001", "BARANG SATU", "05.01.1 .001.01", "10", "A", "1.00", "01/01/2027", "12.17", "12.00", "1.00", "Normal", "Normal"],
    ["10000002", "BARANG DUA", "05.01.2 .001.01", "6", "B", "1.50", "01/03/2026", "1.97", "6.00", "1.00", "Mendekati Exp", "Masalah"]
  ]);

  U.judul("D. Resume per ZONA (zona NR tampil sebagai 00 = LT yang tidak ada di PSPQ)");
  eq("header resume", R.REXPDATE.header, ["ZONA", "EXPIRED", "MINUMUR", "MAXUMUR", "NORMAL", "NOTPAJANG", "TDKUMUR", "NOWAJAR"]);
  eq("REXPDATE (STORAGE bermasalah)", R.REXPDATE.rows, [
    ["01", "1", "1", "0", "0", "0", "0", "0"],
    ["02", "0", "1", "0", "0", "0", "0", "0"],
    ["13", "0", "0", "0", "0", "0", "0", "1"],
    ["00", "0", "1", "0", "0", "0", "0", "0"]
  ]);
  eq("RDISEXPDATE (semua DISPLAY 1xxxx)", R.RDISEXPDATE.rows, [
    ["01", "0", "0", "0", "0", "0", "0", "0"],
    ["02", "0", "0", "0", "0", "0", "0", "0"],
    ["13", "0", "1", "0", "1", "0", "0", "0"],
    ["00", "0", "0", "0", "0", "0", "0", "0"]
  ]);

  U.judul("E. RM / EXPRM (PLU di RM.csv yang bermasalah)");
  eq("RM: 4 baris (D2, S2, S3, S11)", R.RM.rows.map(r => [r[0], r[5], r[6], r[16], r[17]]), [
    ["10000002", "DISPLAY", "05.01.2 .001.01", "Mendekati Exp", "Masalah"],
    ["10000002", "STORAGE", "01.05.3 .02.1", "Mendekati Exp", "Masalah"],
    ["10000003", "STORAGE", "02.01.1 .01.1", "EXPIRED", "Masalah"],
    ["10000002", "STORAGE", "07.01.1 .01.1", "Mendekati Exp", "Masalah"]
  ]);
  eq("RM baris D2 lengkap 21 kolom", R.RM.rows[0],
    ["10000002", "BARANG DUA", "5", "13", "05", "DISPLAY", "05.01.2 .001.01", "6", "B", "4", "1.50", "01/03/2026", "1.97", "6.00", "1.00", "32.83", "Mendekati Exp", "Masalah", "1", "11111", "FOOD"]);
  eq("RM baris S3 (EXPIRED, PERSN negatif dibulatkan)", R.RM.rows[2],
    ["10000003", "BARANG TIGA", "8", "01", "02", "STORAGE", "02.01.1 .01.1", "30", "C", "6", "5.00", "15/12/2025", "-0.57", "6.00", "1.00", "-9.50", "EXPIRED", "Masalah", "1", "10405", "FOOD"]);
  eq("EXPRM", R.EXPRM.rows, [
    ["01", "1", "1", "0", "0", "0", "0", "0"],
    ["02", "0", "0", "0", "0", "0", "0", "0"],
    ["13", "0", "1", "0", "0", "0", "0", "0"],
    ["00", "0", "1", "0", "0", "0", "0", "0"]
  ]);

  U.judul("F. FIFO / FOKUS_TDKFIFO (DISPLAY lebih baru dari exp terkecil di STORAGE; LOKASI dipotong 12)");
  const fifoD2 = ["10000002", "BARANG DUA", "5", "13", "05", "DISPLAY", "05.01.2 .001", "6", "40", "B", "4", "1.50", "01/03/2026", "01/02/2026", "01.05.3 .02.1", "1.97", "6.00", "1.00", "32.83", "TDK FIFO", "1"];
  eq("FIFO (PLU di RM.csv)", R.FIFO.rows, [fifoD2]);
  eq("FOKUS_TDKFIFO (PLU di FOKUS.csv)", R.FOKUS_TDKFIFO.rows, [fifoD2]);

  U.judul("G. Perilaku tepi");
  const o2 = E.expRun(Object.assign({}, inp, { rm: null, fokus: null }));
  eq("tanpa RM.csv & FOKUS.csv: RM/EXPRM/FIFO/FOKUS kosong + catatan", [o2.reports.RM.count, o2.reports.FIFO.count, o2.reports.FOKUS_TDKFIFO.count, o2.notes.length], [0, 0, 0, 2]);
  U.lempar("tanggal acuan tidak valid -> berhenti", () => E.expRun(Object.assign({}, inp, { tanggal: "31/02/2026" })), /Tanggal acuan/);
  const o3 = E.expRun(Object.assign({}, inp, { tanggal: "01/02/2026" }));
  eq("tanggal acuan 01/02/2026 menggeser ED_STORAGE (S2: 0 hari -> 0.00, EXPIRED/NORMAL ditentukan ulang)",
    o3.reports.EXPSTORAGE.rows[1].slice(7, 12), ["0.00", "6.00", "1.00", "EXPIRED", "Masalah"]);
  eq("pembulatan FoxPro: setengah menjauhi nol", [E.rd(0.285, 2), E.rd(-0.285, 2), E.rd(2.5, 0), E.rd(-2.5, 0)], [0.29, -0.29, 3, -3]);
  eq("VAL() memakai angka di awal teks", [E.val("12 BULAN"), E.val("abc"), E.val(" 7.5x"), E.val("")], [12, 0, 7.5, 0]);
};
