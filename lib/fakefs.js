"use strict";
/* Folder palsu di memori yang meniru FileSystemDirectoryHandle (cukup untuk kode backup SUMBER). */
function domErr(name, msg) { const e = new Error(msg || name); e.name = name; return e; }

function buatFolder(nama, gagal) {
  /* gagal = { baca, tulis, cek: Set<nama file> } -> melempar kesalahan yang BUKAN "tidak ada" */
  gagal = gagal || { baca: new Set(), tulis: new Set(), cek: new Set() };
  const files = new Map(), dirs = new Map();
  const dir = {
    kind: "directory", name: nama, _files: files, _dirs: dirs, gagal,
    async getFileHandle(n, o) {
      if (gagal.cek && gagal.cek.has(n) && !(o && o.create)) throw domErr("NotAllowedError", "Akses ditolak: " + n);
      if (!files.has(n)) {
        if (o && o.create) files.set(n, { teks: "" });
        else throw domErr("NotFoundError", "A requested file or directory could not be found: " + n);
      }
      return {
        kind: "file", name: n,
        async getFile() {
          if (gagal.baca.has(n)) throw domErr("NotReadableError", "The requested file could not be read: " + n);
          const t = files.get(n).teks;
          return { name: n, size: Buffer.byteLength(t), text: async () => t, arrayBuffer: async () => new TextEncoder().encode(t).buffer };
        },
        async createWritable() {
          if (gagal.tulis.has(n)) throw domErr("NoModificationAllowedError", "Tidak bisa menulis: " + n);
          let buf = "";
          return {
            async write(data) {
              if (typeof data === "string") buf += data;
              else if (data && typeof data.text === "function") buf += await data.text();
              else buf += Buffer.from(data).toString("utf8");
            },
            async close() { files.get(n).teks = buf; }
          };
        }
      };
    },
    async getDirectoryHandle(n, o) {
      if (!dirs.has(n)) {
        if (o && o.create) dirs.set(n, buatFolder(n, gagal));
        else throw domErr("NotFoundError", "Folder tidak ada: " + n);
      }
      return dirs.get(n);
    },
    /* alat bantu tes */
    baca(jalur) {
      const p = jalur.split("/"); let d = dir;
      for (let i = 0; i < p.length - 1; i++) { d = d._dirs.get(p[i]); if (!d) return null; }
      const f = d._files.get(p[p.length - 1]);
      return f ? f.teks : null;
    },
    tulis(jalur, teks) {
      const p = jalur.split("/"); let d = dir;
      for (let i = 0; i < p.length - 1; i++) { if (!d._dirs.has(p[i])) d._dirs.set(p[i], buatFolder(p[i], gagal)); d = d._dirs.get(p[i]); }
      d._files.set(p[p.length - 1], { teks });
    },
    daftar(jalur) {
      let d = dir;
      (jalur ? jalur.split("/") : []).forEach(x => { d = d && d._dirs.get(x); });
      return d ? Array.from(d._files.keys()).sort() : null;
    }
  };
  return dir;
}
module.exports = { buatFolder, domErr };
