"use strict";
/* Pakai:  node jalankan_tes.js [lokasi\index.html] [nama-tes]
   Tanpa argumen: mencari index.html di folder ini / satu tingkat di atas.
   nama-tes (opsional) = hanya tes yang namanya mengandung kata itu, mis. "frac". */
const fs = require("fs"), path = require("path");
const M = require("./lib/muat.js"), U = require("./lib/uji.js");

const calon = [process.argv[2], path.join(__dirname, "index.html"), path.join(__dirname, "..", "index.html"), path.join(__dirname, "..", "app", "index.html")];
const berkas = calon.filter(Boolean).find(p => fs.existsSync(p) && fs.statSync(p).isFile());
if (!berkas) { console.error("index.html tidak ditemukan. Pakai: node jalankan_tes.js C:\\jalur\\index.html"); process.exit(2); }
const filter = (process.argv[3] || "").toLowerCase();

(async function () {
  const html = M.bacaHtml(berkas);
  const versi = (/name="npb-version" content="([^"]+)"/.exec(html) || [])[1] || "?";
  console.log("Menguji: " + berkas + "  (versi " + versi + ")");
  const dir = path.join(__dirname, "tes");
  const daftar = fs.readdirSync(dir).filter(f => /\.test\.js$/.test(f) && f.toLowerCase().indexOf(filter) >= 0).sort();
  let semuaGagal = 0, semuaLulus = 0; const rincian = [];
  for (const f of daftar) {
    console.log("\n================ " + f + " ================");
    U.reset();
    try { await require(path.join(dir, f))({ html, M, U, berkas }); }
    catch (e) { console.log("  GAGAL (kesalahan tak terduga) " + (e && e.stack || e)); U.eq("tes berjalan sampai selesai: " + f, false, true); }
    const r = U.ringkas(); semuaLulus += r.lulus; semuaGagal += r.gagal;
    rincian.push([f, r.lulus, r.gagal]);
  }
  console.log("\n================ RINGKASAN ================");
  rincian.forEach(r => console.log((r[2] ? "  GAGAL " : "  ok    ") + r[0].padEnd(24) + r[1] + " lulus, " + r[2] + " gagal"));
  console.log("\nTOTAL: " + semuaLulus + " lulus, " + semuaGagal + " gagal");
  process.exit(semuaGagal ? 1 : 0);
})();
