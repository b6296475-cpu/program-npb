"use strict";
/* AKUN (login): aturan menggabungkan daftar pengguna antar komputer (v1.66).
   Yang dijaga: rekaman terbaru menang, penghapusan ("batu nisan") ikut tersinkron dan tidak hidup lagi,
   semua komputer memilih rekaman yang SAMA (tanpa tulis bolak-balik), stempel selalu lebih baru dari yang digantikan.
   Fungsi diambil langsung dari index.html (bukan salinan). */

module.exports = async function (T) {
  const U = T.U, eq = U.eq, benar = U.benar;
  const sc = T.M.skrip(T.html).find(x => x.code.indexOf("window.__NPB_LOGIN__") >= 0);
  if (!sc) throw new Error("blok login tidak ditemukan");
  const c = sc.code;

  function ambil(n) {
    const a = c.indexOf("\n  function " + n + "(");
    if (a < 0) throw new Error("fungsi " + n + " tidak ditemukan");
    const awal = a + 1, akhirBaris = c.indexOf("\n", awal);
    const baris = c.slice(awal, akhirBaris);
    const buka = (baris.match(/\{/g) || []).length, tutup = (baris.match(/\}/g) || []).length;
    if (buka > 0 && buka === tutup) return baris + "\n";                 /* fungsi satu baris */
    const b = c.indexOf("\n  }\n", awal);
    if (b < 0) throw new Error("akhir fungsi " + n + " tidak ditemukan");
    return c.slice(awal, b + 5);
  }
  const F = new Function(["pad2", "today", "stamp", "stampAfter", "newerUser", "canon", "mergeUserLists"].map(ambil).join("") +
    "\nreturn { stamp: stamp, stampAfter: stampAfter, newerUser: newerUser, canon: canon, mergeUserLists: mergeUserLists };")();

  const R = (u, d, o) => Object.assign({ u: u, n: "N" + u, r: "operator", s: "s1", h: "h1", m: 0, d: d }, o || {});
  const T0 = (u, d) => ({ u: u, del: 1, d: d });                          /* batu nisan */

  U.judul("A. newerUser: siapa yang menang");
  eq("tanggal lebih baru menang (kedua urutan)", [F.newerUser(R("a", "2026-12-01"), R("a", "2026-12-02")).d, F.newerUser(R("a", "2026-12-02"), R("a", "2026-12-01")).d], ["2026-12-02", "2026-12-02"]);
  eq("tanggal-saja lama < tanggal+jam hari yang sama", F.newerUser(R("a", "2026-12-13"), R("a", "2026-12-13 00:00:01")).d, "2026-12-13 00:00:01");
  eq("seri: penghapusan menang (a=hidup, b=batu nisan)", !!F.newerUser(R("a", "2026-12-13 10:00:00"), T0("a", "2026-12-13 10:00:00")).del, true);
  eq("seri: penghapusan menang (a=batu nisan, b=hidup)", !!F.newerUser(T0("a", "2026-12-13 10:00:00"), R("a", "2026-12-13 10:00:00")).del, true);
  eq("seri hidup-hidup beda hash: hash terbesar menang (kedua urutan)",
    [F.newerUser(R("a", "2026-12-06", { h: "aaa" }), R("a", "2026-12-06", { h: "bbb" })).h, F.newerUser(R("a", "2026-12-06", { h: "bbb" }), R("a", "2026-12-06", { h: "aaa" })).h], ["bbb", "bbb"]);
  eq("rekaman tanpa tanggal kalah dari yang bertanggal", F.newerUser({ u: "a", h: "x" }, R("a", "2020-01-01")).d, "2020-01-01");

  U.judul("B. mergeUserLists");
  let g = F.mergeUserLists([R("a", "2026-12-01"), R("b", "2026-12-01")], [T0("b", "2026-12-02")]);
  eq("batu nisan lebih baru menggantikan akun hidup", g.map(x => x.u + (x.del ? ":del" : "")), ["a", "b:del"]);
  g = F.mergeUserLists([T0("b", "2026-12-02")], [R("b", "2026-12-03 09:00:00")]);
  eq("akun dibuat ulang (lebih baru) menggantikan batu nisan", g.map(x => x.u + (x.del ? ":del" : "")), ["b"]);
  g = F.mergeUserLists([R("a", "2026-12-01")], [R("A", "2026-12-05", { h: "baru" }), R("c", "2026-12-01")]);
  eq("nama pengguna tidak peka huruf besar/kecil; pengguna baru ditambahkan", g.map(x => x.u + ":" + x.h), ["A:baru", "c:h1"]);

  U.judul("C. canon: perbandingan ISI");
  eq("urutan baris tidak berpengaruh", F.canon([R("a", "d1"), R("b", "d1")]) === F.canon([R("b", "d1"), R("a", "d1")]), true);
  eq("urutan kunci & m=true/1 tidak berpengaruh", F.canon([{ m: true, d: "d1", h: "h1", s: "s1", r: "operator", n: "Na", u: "a" }]) === F.canon([R("a", "d1", { m: 1 })]), true);
  eq("beda hash terdeteksi", F.canon([R("a", "d1")]) !== F.canon([R("a", "d1", { h: "h2" })]), true);
  eq("batu nisan vs hidup terdeteksi", F.canon([R("a", "d1")]) !== F.canon([T0("a", "d1")]), true);

  U.judul("D. Konvergensi: urutan sinkron tidak mengubah hasil (tidak ada tulis bolak-balik)");
  let seed = 20261213;
  const acak = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const nama = ["a", "b", "c", "d"], tgl = ["2026-12-06", "2026-12-13", "2026-12-13 09:00:00", "2026-12-13 09:00:01", "2026-12-14 00:00:00"];
  const buatDaftar = () => {
    const n = Math.floor(acak() * 5), pakai = nama.filter(() => acak() < 0.7).slice(0, n || 1), out = [];
    pakai.forEach(u => {
      const d = tgl[Math.floor(acak() * tgl.length)], v = acak() < 0.5 ? 1 : 2;
      out.push(acak() < 0.3 ? T0(u, d) : R(u, d, { h: "h" + v, s: "s" + v, n: "N" + v }));
    });
    return out;
  };
  let kom = 0, idem = 0, asos = 0; const N = 400;
  for (let i = 0; i < N; i++) {
    const A = buatDaftar(), B = buatDaftar(), C = buatDaftar(), M = F.mergeUserLists(A, B);
    if (F.canon(M) === F.canon(F.mergeUserLists(B, A))) kom++;
    if (F.canon(F.mergeUserLists(M, A)) === F.canon(M) && F.canon(F.mergeUserLists(M, B)) === F.canon(M)) idem++;
    if (F.canon(F.mergeUserLists(M, C)) === F.canon(F.mergeUserLists(A, F.mergeUserLists(B, C)))) asos++;
  }
  eq("komutatif: merge(A,B) = merge(B,A) pada " + N + " pasang acak", kom, N);
  eq("idempoten: menggabung ulang tidak mengubah hasil", idem, N);
  eq("asosiatif: urutan tiga komputer tidak berpengaruh", asos, N);

  U.judul("E. stampAfter: selalu lebih baru dari yang digantikan");
  const fmt = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/;
  benar("tanpa pendahulu -> stempel sekarang berformat tanggal+jam", fmt.test(F.stampAfter("")) && fmt.test(F.stampAfter(undefined)));
  eq("pendahulu lampau -> stempel sekarang", F.stampAfter("2000-01-01") >= F.stamp().slice(0, 10), true);
  eq("pendahulu jauh di depan (jam PC tertinggal): +1 detik", F.stampAfter("2099-06-01 12:00:00"), "2099-06-01 12:00:01");
  eq("lintas hari/bulan/tahun", [F.stampAfter("2099-06-01 23:59:59"), F.stampAfter("2099-12-31 23:59:59")], ["2099-06-02 00:00:00", "2100-01-01 00:00:00"]);
  eq("pendahulu hanya tanggal (format lama)", F.stampAfter("2099-06-01"), "2099-06-01 00:00:01");
  let ok = true;
  ["2099-01-01", "2099-01-01 00:00:00", "2099-03-31 23:59:59", "2099-02-28 23:59:59"].forEach(o => { if (!(F.stampAfter(o) > o)) ok = false; });
  benar("hasil selalu lebih besar dari pendahulu (urut teks)", ok);
};
