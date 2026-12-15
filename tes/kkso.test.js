"use strict";
/* Uji KKSOCORE.kksoRun terhadap aturan kkso.prg (dihitung tangan dari prg) + peringatan kolom v1.66. */
module.exports = async function (T) {
  const U = T.U, core = T.M.muatKkso(T.html);
  const eq = U.eq;
  const now = new Date(), pad = n => (n < 10 ? "0" : "") + n;
  const tgl = pad(now.getDate()) + "/" + pad(now.getMonth() + 1) + "/" + now.getFullYear();
  const B = pad(now.getMonth() + 1);

  function inputs(over) {
    const mstx = [{ name: "MSTXHG" + B + "01.CSV", lastModified: Date.now(), text: [
      "GUDANG,RTYPE,TOKO,PRDCD,QTY,TANGGAL1",
      "G001,Y,G034,10000001,5,12/08/2026",
      "G001,Y,G034,10000001,2.5,12/08/2026",
      "G001,Y,G035,10000001,100,12/08/2026",   // TOKO lain -> buang
      "G001,N,G034,10000001,100,12/08/2026",   // RTYPE lain -> buang
      "GUDANG X,Y,G034,10000001,100,12/08/2026" // awalan GUDANG -> buang
    ].join("\n") }];
    const lpp = [
      "DIVISI,DEPT,KATEGORI,PLU,DESC2,PTAG,QTY_LPP,QTY_PLANO,PUTPICK,SELISIH",
      "D,D,K,10000001,BARANG SATU,,10.4,0,0,-2",
      "D,D,K,10000002,LINE NOL,,5,0,0,0",
      "D,D,K,10000003,TANPA LOKASI,,7,0,0,0",
      "D,D,K,10000004,NON DRY CAT4,,9,0,0,0",
      "D,D,K,10000005,PTAG R,R,9,0,0,0",
      "D,D,K,20038946,KONTAINER,,9,0,0,0",
      "D,D,K,10000007,LPP NOL,,0,0,0,0",
      "D,D,K,10000008,VIRTUAL TAG E,E,3,3,0,1",
      "D,D,K,10000009,VIRTUAL TAG X,X,4,0,0,0",
      "D,D,K,10000010,BUKAN TDKPICK,,6,0,0,0",
      "D,D,K,10000011,PEMBULATAN,,2.5,0,0,-2.5"
    ].join("\n");
    const disp = [
      "LINE,RAK,SHELF,CELL,SUBCELL,PLU,NAMA,QTY",
      "05,01,01,001,01,10000001,N,40",
      "06,01,01,001,01,10000001,N,99",         // lokasi kedua -> kalah (pertama menang)
      "00,01,01,001,01,10000002,N,1",
      "05,02,01,001,01,10000004,N,2",
      "05,02,02,001,01,10000005,N,2",
      "05,03,01,001,01,20038946,N,2",
      "05,03,02,001,01,10000007,N,2",
      "V1,01,01,001,01,10000008,N,6",
      "V1,01,01,001,01,10000009,N,6",
      "05,04,01,001,01,10000010,N,2",
      "7,01,01,001,01,10000011,N,2"
    ].join("\n");
    const mdc = [
      "PRDCD,CAT_COD,ACOST,LCOST,FRAC,LT",
      "10000001,11111,100,10,1,A", "10000002,11111,100,10,1,A", "10000003,11111,100,10,1,A",
      "10000004,40001,100,10,1,A", "10000005,11111,100,10,1,A", "20038946,11111,100,10,1,A",
      "10000007,11111,100,10,1,A", "10000008,11111,100,10,1,A", "10000009,11111,100,10,1,A",
      "10000010,11111,100,10,1,A", "10000011,1234567890,1234.5,10.4,1,A"
    ].join("\n");
    const minor = [
      "PLU,DESC,FRACTION,PLANOGRAM,TYPE_RAK,MINOR",
      "10000001,x,1,p,TDKPICK,1", "10000002,x,1,p,TDKPICK,1", "10000003,x,1,p,TDKPICK,1",
      "10000004,x,1,p,TDKPICK,1", "10000005,x,1,p,TDKPICK,1", "20038946,x,1,p,TDKPICK,1",
      "10000007,x,1,p,TDKPICK,1", "10000008,x,1,p,TDKPICK,1", "10000009,x,1,p,TDKPICK,1",
      "10000010,x,1,p,PICK,1", "10000011,x,1,p,TDKPICK LONGNAME,1"
    ].join("\n");
    const item00 = "PRDCD,KET\n10000001,TOKO\n";
    const virt = "TABLOK,JMLH\nV1.01.01.001.01,5\n";
    const inp = { tanggal: tgl, mstx, lpp, disp,
      masterdc: { kind: "csv", text: mdc }, stor: { kind: "csv", text: "PRDCD,QTY\n10000008,12\n" },
      minor, item00, virtual: virt };
    return Object.assign(inp, over || {});
  }

  U.judul("A. Jalur normal (aturan prg dihitung tangan)");
  const out = core.kksoRun(inputs());
  const l00 = out.reports.LINE00.rows;
  eq("LINE00 header (13 kolom prg baris 727)", out.reports.LINE00.header,
    ["PRDCD","DESC2","LT","LOKASI","PTAG","LPP","PLANO","PUTPICK","RUPIAH","KET_LT","TYPE_ITEM","KET_ORDER","KETERANGAN"]);
  eq("LINE00 PLU yang lolos", l00.map(r => r[0]),
    ["10000001","10000002","10000003","10000008","10000009","10000011"]);
  const by = id => l00.find(r => r[0] === id);
  eq("LINE00 LT 00 ikut (LINE00 dibuat sebelum DELETE LT 00)", by("10000002")[2], "00");
  eq("LINE00 tanpa lokasi ikut, LOKASI kosong", [by("10000003")[2], by("10000003")[3]], ["", ""]);
  eq("LINE00 KETERANGAN dari ITEM00 / default DCI", [by("10000001")[12], by("10000002")[12]], ["TOKO", "DCI"]);
  eq("LINE00 KET_ORDER PTAG E=AKTIF, X=NON EDSL, kosong=AKTIF", [by("10000008")[11], by("10000009")[11], by("10000001")[11]], ["AKTIF","NON EDSL","AKTIF"]);
  eq("LINE00 LOKASI baris 1 = lokasi DISP pertama", by("10000001")[3], "05.01.01.001.01");
  eq("LINE00 RUPIAH = ACOST(bulat)*LPP(bulat): 1235*3", by("10000011")[8], 3705);
  eq("LINE00 KET_LT dipotong 10 (UP_RAK->KET_LT C(10))", by("10000011")[9], "TDKPICK LO");
  eq("LINE00 LINE satu digit -> LT '7.'", by("10000011")[2], "7.");

  const so2 = out.so2;
  const s = id => so2.find(r => r.PRDCD === id);
  eq("SO2 tanpa LT 00/99/kosong", so2.some(r => r.LT === "00" || r.LT === "99" || r.LT === ""), false);
  eq("SO2 DIS ambil QTY lokasi pertama", s("10000001").DIS, 40);
  eq("SO2 NKL = Y+G034 saja: 5+2.5 -> 8", s("10000001").NKL, 8);
  eq("SO2 RUPIAH = LCOST*SELISIH = 10*-2", s("10000001").RUPIAH, -20);
  eq("SO2 RUPIAH pembulatan 10.4*-3=-31.2 -> -31", s("10000011").RUPIAH, -31);
  eq("SO2 CAT_COD dipotong 8", s("10000011").CAT_COD, "12345678");
  eq("SO2 LPP 2.5 -> 3, SELISIH -2.5 -> -3", [s("10000011").LPP, s("10000011").SELISIH], [3, -3]);
  eq("SO2 LPP=0 & PLANO=0 dihapus (prg 306-307)", !!s("10000007"), false);
  eq("SO2 TYPE '>5 JT' hanya bila |RUPIAH|>100000", so2.filter(r => r.TYPE).length, 0);

  const lv = out.reports.LINEVIRTUAL.rows;
  eq("LINEVIRTUAL isi: 2 baris V1", lv.map(r => r[0]), ["10000008","10000009"]);
  eq("LINEVIRTUAL STOR dari STOR upload", lv[0][2], 12);
  eq("LINEVIRTUAL 14 kolom", out.reports.LINEVIRTUAL.header.length, 14);
  eq("RESUME_VIR V1: tag aktif 1, tdk aktif 1", out.reports.RESUME_VIR.rows, [["V1", 1, 1]]);


    U.judul("B. Kolom dicari lewat NAMA (FoxPro APPEND FROM = POSISI) -> kolom hilang HARUS diperingatkan (v1.66)");
    let r = core.kksoRun(inputs({ lpp: inputs().lpp.replace("QTY_LPP", "STOK_LPP") }));
    eq("judul LPP salah -> LPP jadi 0 semua (LINE00 kosong)", r.reports.LINE00.rows.length, 0);
    U.benar("   ...dan ADA peringatan kolom QTY_LPP/LPP di catatan", r.notes.some(n => /^PERINGATAN: LPP\.CSV tidak punya kolom QTY_LPP\/LPP/.test(n)));
    r = core.kksoRun(inputs({ minor: inputs().minor.replace("TYPE_RAK", "TIPE_RAK") }));
    eq("judul MINOR TYPE_RAK salah -> LINE00 kosong", r.reports.LINE00.rows.length, 0);
    U.benar("   ...dan ADA peringatan kolom TYPE_RAK", r.notes.some(n => /MINOR\.CSV tidak punya kolom TYPE_RAK/.test(n)));
    r = core.kksoRun(inputs({ disp: inputs().disp.replace("SUBCELL", "SUB") }));
    U.benar("DISP tanpa SUBCELL -> peringatan", r.notes.some(n => /DISP\.CSV tidak punya kolom SUBCELL/.test(n)));
    r = core.kksoRun(inputs({ masterdc: { kind: "csv", text: inputs().masterdc.text.replace("ACOST", "HRG") } }));
    U.benar("MASTERDC.CSV tanpa ACOST -> peringatan", r.notes.some(n => /MASTERDC\.CSV tidak punya kolom ACOST/.test(n)));
    r = core.kksoRun(inputs());
    eq("data lengkap -> tidak ada peringatan kolom", r.notes.filter(n => /^PERINGATAN/.test(n)), []);
    U.lempar("MSTXHG tanpa kolom RTYPE -> berhenti (semua baris terbuang diam-diam sebelumnya)", () =>
      core.kksoRun(inputs({ mstx: [{ name: "MSTXHG" + B + "01.CSV", lastModified: Date.now(), text: "GUDANG,TOKO,PRDCD,QTY\nG,G034,10000001,5\n" }] })), /RTYPE/);
    U.lempar("MSTXHG tanpa kolom TOKO -> berhenti", () =>
      core.kksoRun(inputs({ mstx: [{ name: "MSTXHG" + B + "01.CSV", lastModified: Date.now(), text: "GUDANG,RTYPE,PRDCD,QTY\nG,Y,10000001,5\n" }] })), /TOKO/);
    r = core.kksoRun(inputs({ item00: null }));
    eq("ITEM00 tidak diunggah -> semua KETERANGAN 'DCI'", r.reports.LINE00.rows.every(x => x[12] === "DCI"), true);
    r = core.kksoRun(inputs({ stor: null }));
    eq("STOR tidak diunggah -> LINEVIRTUAL.STOR=0 (ada catatan)", [r.reports.LINEVIRTUAL.rows[0][2], r.notes.some(n => /STOR/.test(n))], [0, true]);

  U.judul("C. Validasi tanggal file (prg baris 64)");
  let thrown = "";
  try { core.kksoRun(inputs({ mstx: [{ name: "MSTXHG" + B + "01.CSV", lastModified: Date.now() - 3 * 86400e3, text: "GUDANG,RTYPE,TOKO,PRDCD,QTY\n" }] })); } catch (e) { thrown = e.message; }
  eq("file MSTXHG bukan hari ini -> berhenti", /HARAP UPDATE MSTXHG/.test(thrown), true);
  thrown = "";
  try { core.kksoRun(inputs({ mstx: [{ name: "MSTXHG" + pad((now.getMonth() + 1) % 12 + 1) + "01.CSV", lastModified: Date.now(), text: "x" }] })); } catch (e) { thrown = e.message; }
  eq("file MSTXHG bulan lain -> berhenti (tidak ada file bulan itu)", /Tidak ada file MSTXHG/.test(thrown), true);

  U.judul("D. Dua file MSTXHG: prg memakai yang TERAKHIR (COPY TO FCP sama)");
  const f1 = { name: "MSTXHG" + B + "01.CSV", lastModified: Date.now(), text: "GUDANG,RTYPE,TOKO,PRDCD,QTY\nG,Y,G034,10000001,100\n" };
  const f2 = { name: "MSTXHG" + B + "02.CSV", lastModified: Date.now(), text: "GUDANG,RTYPE,TOKO,PRDCD,QTY\nG,Y,G034,10000001,7\n" };
  r = core.kksoRun(inputs({ mstx: [f2, f1] }));
  eq("NKL hanya dari file terakhir menurut abjad (07, bukan 107)", r.so2.find(x => x.PRDCD === "10000001").NKL, 7);

};
