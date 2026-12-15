"use strict";
/* SUMBER: backupToFolder (v1.66) — riwayat_backup.csv & manifest.json tidak boleh tertimpa bila baca gagal,
   manifest rusak disimpan dulu, kegagalan tulis dilaporkan (bukan "OK" palsu). */
const { buatFolder } = require("../lib/fakefs.js");

module.exports = async function (T) {
  const U = T.U, eq = U.eq;
  /* ambil fungsi ASLI dari index.html (bukan salinan) */
  const sc = T.M.skrip(T.html).find(x => x.code.indexOf("async function backupToFolder(rec)") >= 0);
  if (!sc) throw new Error("backupToFolder tidak ditemukan");
  const c = sc.code;
  const baris1 = ["pad2", "dateFolder", "timeTag", "safeName", "folderRoot"].map(n => {
    const m = new RegExp("^  function " + n + "\\([^\\n]*\\n", "m").exec(c);
    if (!m) throw new Error("fungsi " + n + " tidak ditemukan");
    return m[0];
  }).join("");
  const a = c.indexOf("  async function ensureWrite() {"), b = c.indexOf("  /* ---------- simpan slot + backup");
  if (a < 0 || b < 0 || b < a) throw new Error("blok backup tidak ditemukan");
  const bangun = new Function("dataFolderHandle", "ensureFolderPermission", "fixedFolderBad",
    baris1 + c.slice(a, b) + "\nreturn { backupToFolder: backupToFolder, uniqueName: uniqueName, dateFolder: dateFolder };");

  const tgl = (() => { const d = new Date(), p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); })();
  const berkas = (nama, isi) => ({ name: nama, size: Buffer.byteLength(isi), lastModified: 1, text: async () => isi });
  const rec = (key, label, folder, files) => ({ key, label, folder, name: files[0].name, count: files.length, uploaded: "2026-12-12T01:00:00.000Z", multi: false, files });
  const jsonOf = t => JSON.parse(t);
  const barisCsv = t => t.split("\r\n").filter(Boolean);

  U.judul("A. Folder baru: salinan SUMBER + BACKUP + riwayat + manifest");
  let root = buatFolder("DATA");
  let api = bangun(root, async () => true, false);
  let h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n1\n")]));
  eq("ok tanpa peringatan", [h.ok, h.warn], [true, []]);
  eq("salinan SUMBER & BACKUP", [root.baca("SUMBER/MINOR/" + tgl + "/Minor.csv"), root.baca("BACKUP/Minor.csv/" + tgl + "/Minor.csv")], ["PLU\n1\n", "PLU\n1\n"]);
  let rw = barisCsv(root.baca("BACKUP/riwayat_backup.csv"));
  eq("riwayat: header + 1 baris", [rw.length, rw[0], rw[1].split(";").slice(1, 4)], [2, "waktu;fitur;slot;nama file;tanggal;ukuran (byte);lokasi backup", ["SUMBER", "MINOR", "Minor.csv"]]);
  eq("manifest: slot minor", Object.keys(jsonOf(root.baca("SUMBER/manifest.json")).slots), ["minor"]);

  U.judul("B. Upload ke-2 (slot lain): riwayat ditambah, manifest digabung");
  h = await api.backupToFolder(rec("lpp", "LPP", "LPP", [berkas("Lpp.csv", "PLU\n2\n")]));
  rw = barisCsv(root.baca("BACKUP/riwayat_backup.csv"));
  eq("riwayat 3 baris, manifest 2 slot", [rw.length, Object.keys(jsonOf(root.baca("SUMBER/manifest.json")).slots).sort(), h.warn], [3, ["lpp", "minor"], []]);
  h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n9\n")]));
  eq("nama file sama di hari sama TIDAK menimpa (diberi jam)", [root.baca("SUMBER/MINOR/" + tgl + "/Minor.csv"), root.daftar("SUMBER/MINOR/" + tgl).length], ["PLU\n1\n", 2]);

  U.judul("C. Gagal BACA riwayat (bukan 'tidak ada') -> riwayat lama TIDAK ditimpa");
  const sebelum = root.baca("BACKUP/riwayat_backup.csv");
  root._files; /* akar */
  const gagal = { baca: new Set(["riwayat_backup.csv"]), tulis: new Set(), cek: new Set() };
  root = buatFolder("DATA", gagal); api = bangun(root, async () => true, false);
  root.tulis("BACKUP/riwayat_backup.csv", sebelum);
  root.tulis("SUMBER/manifest.json", JSON.stringify({ v: 2, slots: { lama: { slot: "LAMA" } } }));
  h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n1\n")]));
  eq("riwayat utuh, ada peringatan, salinan tetap dibuat, status tetap ok", [root.baca("BACKUP/riwayat_backup.csv") === sebelum, h.ok, h.warn.length, /riwayat_backup\.csv belum diperbarui/.test(h.warn[0] || ""), root.baca("BACKUP/Minor.csv/" + tgl + "/Minor.csv")], [true, true, 1, true, "PLU\n1\n"]);
  eq("manifest tetap digabung (slot lama + baru)", Object.keys(jsonOf(root.baca("SUMBER/manifest.json")).slots).sort(), ["lama", "minor"]);

  U.judul("D. Gagal BACA manifest -> manifest lama TIDAK ditimpa");
  gagal.baca = new Set(["manifest.json"]);
  const manifestLama = root.baca("SUMBER/manifest.json");
  h = await api.backupToFolder(rec("lpp", "LPP", "LPP", [berkas("Lpp.csv", "PLU\n2\n")]));
  eq("manifest utuh + peringatan", [root.baca("SUMBER/manifest.json") === manifestLama, h.ok, h.warn.length, /manifest\.json belum diperbarui/.test(h.warn[0] || "")], [true, true, 1, true]);

  U.judul("E. Manifest RUSAK (JSON tidak valid) -> salinannya disimpan, manifest baru dibuat");
  root = buatFolder("DATA"); api = bangun(root, async () => true, false);
  root.tulis("SUMBER/manifest.json", "{ini bukan json");
  h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n1\n")]));
  const rusak = (root.daftar("SUMBER") || []).filter(n => /^manifest_rusak_.*\.json$/.test(n));
  eq("salinan rusak ada & isinya persis asli", [rusak.length, root.baca("SUMBER/" + rusak[0])], [1, "{ini bukan json"]);
  eq("manifest baru valid berisi slot minor + peringatan", [Object.keys(jsonOf(root.baca("SUMBER/manifest.json")).slots), h.ok, /manifest\.json rusak/.test(h.warn[0] || "")], [["minor"], true, true]);
  root.tulis("SUMBER/manifest.json", JSON.stringify({ v: 2, x: 1 }));
  h = await api.backupToFolder(rec("lpp", "LPP", "LPP", [berkas("Lpp.csv", "PLU\n2\n")]));
  eq("JSON valid tapi bentuk salah (tanpa 'slots') diperlakukan rusak juga", [h.warn.length, Object.keys(jsonOf(root.baca("SUMBER/manifest.json")).slots)], [1, ["lpp"]]);

  U.judul("F. Gagal TULIS riwayat/manifest -> dilaporkan, bukan 'OK' palsu");
  const g2 = { baca: new Set(), tulis: new Set(["riwayat_backup.csv", "manifest.json"]), cek: new Set() };
  root = buatFolder("DATA", g2); api = bangun(root, async () => true, false);
  h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n1\n")]));
  eq("2 peringatan, salinan file tetap tersimpan", [h.ok, h.warn.length, root.baca("BACKUP/Minor.csv/" + tgl + "/Minor.csv")], [true, 2, "PLU\n1\n"]);
  const g3 = { baca: new Set(), tulis: new Set(["Minor.csv"]), cek: new Set() };
  root = buatFolder("DATA", g3); api = bangun(root, async () => true, false);
  h = await api.backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "PLU\n1\n")]));
  eq("gagal tulis SALINAN utama -> ok=false (jelas gagal)", [h.ok, typeof h.err], [false, "string"]);

  U.judul("G. uniqueName: hanya 'tidak ada' yang boleh memakai nama asli");
  const g4 = { baca: new Set(), tulis: new Set(), cek: new Set(["Data.csv"]) };
  const dir = buatFolder("X", g4);
  eq("file belum ada -> nama asli", await api.uniqueName(dir, "Baru.csv"), "Baru.csv");
  dir.tulis("Ada.csv", "x");
  U.benar("file sudah ada -> nama diberi jam", /^Ada_\d{6}\.csv$/.test(await api.uniqueName(dir, "Ada.csv")));
  U.benar("cek GAGAL (akses ditolak) -> diperlakukan 'ada', nama diberi jam, tidak menimpa", /^Data_\d{6}\.csv$/.test(await api.uniqueName(dir, "Data.csv")));

  U.judul("H. Folder data belum dipilih / tak bisa ditulis");
  eq("tanpa folder -> {ok:false, note:'browser'}", (await bangun(null, async () => true, false).backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "x")]))).note, "browser");
  eq("izin ditolak -> {ok:false, note:'browser'}", (await bangun(buatFolder("D"), async () => false, false).backupToFolder(rec("minor", "MINOR", "MINOR", [berkas("Minor.csv", "x")]))).note, "browser");
};
