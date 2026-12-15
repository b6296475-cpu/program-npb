"use strict";
/* Memuat inti (core) langsung dari index.html yang akan dikirim, supaya yang diuji = yang dipakai. */
const fs = require("fs"), vm = require("vm");

function bacaHtml(file) { return fs.readFileSync(file, "utf8"); }

function skrip(html) {
  const out = [], re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (/\bsrc\s*=/.test(m[1])) continue;
    const id = (/\bid="([^"]+)"/.exec(m[1]) || [])[1] || "";
    out.push({ id: id, code: m[2] });
  }
  return out;
}

/* inti UMD: dari "(function (root, factory) {" sampai "});" pertama di awal baris */
function ambilUmd(code, nama) {
  const a = code.indexOf("(function (root, factory) {");
  if (a < 0) throw new Error("UMD tidak ditemukan untuk " + nama);
  const b = code.indexOf("\n});", a);
  if (b < 0) throw new Error("Akhir UMD tidak ditemukan untuk " + nama);
  const src = code.slice(a, b + 4);
  const mod = { exports: {} };
  new Function("module", "self", src)(mod, undefined);
  return mod.exports;
}

function muatKkso(html) {
  const s = skrip(html).find(x => x.id === "npbKksoModule");
  if (!s) throw new Error("npbKksoModule tidak ada");
  return ambilUmd(s.code, "KKSO");
}
function muatExpdate(html) {
  const s = skrip(html).find(x => x.id === "npbExpdateModule");
  if (!s) throw new Error("npbExpdateModule tidak ada");
  return ambilUmd(s.code, "EXPDATE");
}

/* CP = inti LINE00 + FRAC/KDSB/MINOR (tanpa antarmuka). Dijalankan dalam vm dengan DOM palsu. */
function muatCp(html) {
  const ss = skrip(html);
  const base = ss.find(x => /^\s*(\/\*[\s\S]*?\*\/\s*)?var CP = \(function \(\) \{/.test(x.code));
  const l00 = ss.find(x => x.code.indexOf("CP.processLine00 = async function") >= 0);
  const per = ss.find(x => x.code.indexOf("api.processPerubahan = async function") >= 0);
  if (!base || !l00 || !per) throw new Error("Skrip inti CP tidak lengkap (base/line00/perubahan)");
  const noop = function () {};
  const el = new Proxy(function () {}, { get: (t, k) => (k === "style" || k === "classList" || k === "dataset") ? new Proxy({}, { get: () => noop, set: () => true }) : noop, set: () => true, apply: () => el });
  const ctx = {
    console, setTimeout, clearTimeout, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, DataView, Date, Math, JSON, Promise, Object, Array, String, Number, RegExp, Error, isNaN, parseFloat, parseInt,
    navigator: { userAgent: "node-test" },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    document: { getElementById: () => el, createElement: () => el, querySelector: () => el, querySelectorAll: () => [], addEventListener: noop, body: el },
    addEventListener: noop, requestAnimationFrame: noop
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  [base, l00, per].forEach((s, i) => vm.runInContext(s.code, ctx, { filename: "cp-" + i + ".js" }));
  const CP = vm.runInContext("CP", ctx);
  /* tulis ke folder dimatikan: tes membaca hasil dari nilai kembalian (res.files) */
  CP.saveOutputs = async function (files) { CP.__tersimpan = files; return { ok: true, files: files.length }; };
  return { CP, ctx };
}

module.exports = { bacaHtml, skrip, muatKkso, muatExpdate, muatCp };
