"use strict";
/* Penulis DBF (dBase III / FoxPro 2.x, versi 0x03) khusus tes: cukup tipe C, N, D. */
const STRUKTUR = {
  /* struktur asli HASIL\*.DBF dari expdate.prg (dibaca dari DBF kosong hasil FoxPro asli) */
  EXPSTORAGE: [["PRDCD","C",8,0],["NAMA","C",50,0],["LOKASI","C",15,0],["QTY","N",10,0],["KDSB","C",2,0],["CTN","N",10,2],["EXP_DATE","D",8,0],["ED_STORAGE","N",10,2],["UMUR_EXIST","N",10,2],["TPAJANG","N",10,2],["KETERANGAN","C",35,0],["PENJELASAN","C",20,0]],
  REXPDATE: [["ZONA","C",2,0],["EXPIRED","N",10,0],["MINUMUR","N",10,0],["MAXUMUR","N",10,0],["NORMAL","N",10,0],["NOTPAJANG","N",10,0],["TDKUMUR","N",10,0],["NOWAJAR","N",10,0]],
  RM: [["PRDCD","C",8,0],["NAMA","C",50,0],["LPP","N",10,0],["ZONA","C",2,0],["LT","C",2,0],["TIPE","C",15,0],["LOKASI","C",15,0],["QTY","N",10,0],["KDSB","C",2,0],["FRAC","N",10,0],["CTN","N",10,2],["EXP_DATE","D",8,0],["ED_STORAGE","N",10,2],["UMUR_EXIST","N",10,2],["TPAJANG","N",10,2],["PERSN","N",10,2],["KETERANGAN","C",35,0],["PENJELASAN","C",20,0],["ITEM","N",1,0],["CAT_COD","C",6,0],["KATEGORI","C",15,0]],
  FIFO: [["PRDCD","C",8,0],["NAMA","C",50,0],["LPP","N",10,0],["ZONA","C",2,0],["LT","C",2,0],["TIPE","C",15,0],["LOKASI","C",12,0],["QTY","N",10,0],["QST","N",10,0],["KDSB","C",2,0],["FRAC","N",10,0],["CTN","N",10,2],["EXP_DATE","D",8,0],["EXP_MIN","D",8,0],["LOKST","C",15,0],["ED_STORAGE","N",10,2],["UMUR_EXIST","N",10,2],["TPAJANG","N",10,2],["PERSN","N",10,2],["KET","C",35,0],["ITEM","N",1,0]]
};
STRUKTUR.EXPDISPLAY = STRUKTUR.EXPSTORAGE;
STRUKTUR.RDISEXPDATE = STRUKTUR.REXPDATE;
STRUKTUR.EXPRM = STRUKTUR.REXPDATE;
STRUKTUR.FOKUS_TDKFIFO = STRUKTUR.FIFO;

function ymd(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ""); return m ? m[3] + m[2] + m[1] : "        "; }

/* rep = {header, rows(string[][])} dari aplikasi; mengembalikan Buffer DBF. nilai[i][j] boleh diganti lewat opt.ubah */
function tulisDbf(struktur, header, rows) {
  const nf = struktur.length, hlen = 32 + 32 * nf + 1;
  let rlen = 1; struktur.forEach(f => { rlen += f[2]; });
  const buf = Buffer.alloc(hlen + rlen * rows.length + 1, 0x20);
  buf.fill(0, 0, hlen);
  buf[0] = 0x03; buf[1] = 26; buf[2] = 12; buf[3] = 7;
  buf.writeUInt32LE(rows.length, 4); buf.writeUInt16LE(hlen, 8); buf.writeUInt16LE(rlen, 10);
  struktur.forEach((f, i) => {
    const o = 32 + 32 * i;
    buf.write(f[0], o, "latin1"); buf[o + 11] = f[1].charCodeAt(0); buf[o + 16] = f[2]; buf[o + 17] = f[3];
  });
  buf[32 + 32 * nf] = 0x0D;
  rows.forEach((r, ri) => {
    let o = hlen + ri * rlen; buf[o] = 0x20; o++;
    struktur.forEach(f => {
      const idx = header.indexOf(f[0]);
      const v = idx >= 0 ? r[idx] : "";
      let s;
      if (f[1] === "C") s = String(v).slice(0, f[2]).padEnd(f[2], " ");
      else if (f[1] === "D") s = ymd(v);
      else { const n = Number(v); s = (isNaN(n) ? 0 : n).toFixed(f[3]).padStart(f[2], " ").slice(-f[2]); }
      buf.write(s, o, "latin1"); o += f[2];
    });
  });
  buf[hlen + rlen * rows.length] = 0x1A;
  return buf;
}
module.exports = { STRUKTUR, tulisDbf };
