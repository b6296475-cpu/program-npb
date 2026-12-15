"use strict";
/* Penguji mini tanpa dependensi. */
let lulus = 0, gagal = 0;
const daftarGagal = [];

function sama(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function eq(label, got, want) {
  if (sama(got, want)) { lulus++; console.log("  ok    " + label); }
  else {
    gagal++; daftarGagal.push(label);
    console.log("  GAGAL " + label + "\n        dapat   " + JSON.stringify(got) + "\n        harusnya " + JSON.stringify(want));
  }
}
function benar(label, kondisi) { eq(label, !!kondisi, true); }
function lempar(label, fn, re) {
  let msg = null;
  try { fn(); } catch (e) { msg = (e && e.message) || String(e); }
  benar(label + " (harus error" + (re ? " /" + re.source + "/" : "") + ")" + (msg === null ? " - TIDAK ada error" : ""), msg !== null && (!re || re.test(msg)));
}
async function lemparAsync(label, fn, re) {
  let msg = null;
  try { await fn(); } catch (e) { msg = (e && e.message) || String(e); }
  benar(label + " (harus error" + (re ? " /" + re.source + "/" : "") + ")" + (msg === null ? " - TIDAK ada error" : ""), msg !== null && (!re || re.test(msg)));
}
function judul(t) { console.log("\n" + t); }
function ringkas() { return { lulus, gagal, daftarGagal }; }
function reset() { lulus = 0; gagal = 0; daftarGagal.length = 0; }

module.exports = { eq, benar, lempar, lemparAsync, judul, ringkas, reset };
