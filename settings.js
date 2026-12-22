/*
 * Loads rules, licence prices and the kit list from calculator-settings.xlsx.
 * To change a figure, edit that file and upload it over the old one. Anything blank or
 * invalid is ignored and the built-in value (config.js / index.html) is used instead.
 */
(function () {
  "use strict";
  var PRICE_INPUTS = { vvf: "pVvf", vcf: "pVcf", express: "pExpress", win16: "pWin", pxBasic: "pPxBasic",
    pxStandard: "pPxStandard", pxPremium: "pPxPremium", fxGbp: "fxGbp", fxEur: "fxEur" };

  function good(v) { return typeof v === "number" && isFinite(v) && v >= 0; }

  function apply(buffer) {
    var book = XLSX.read(buffer, { type: "array" });
    function rows(name) {
      if (!book.Sheets[name]) throw new Error("missing tab " + name);
      return XLSX.utils.sheet_to_json(book.Sheets[name], { header: 1, defval: "" });
    }
    var rules = rows("Rules"), prices = rows("Licence prices"), kit = rows("Kit list");

    rules.forEach(function (r) {
      var key = r[0], v = r[2];
      if (!good(v)) return;
      if (key === "spareRam" && v < 1) CONFIG.rules.spareRam = v;
      else if (key === "vcpuPerCore" && v > 0) CONFIG.rules.vcpuPerCore = v;
      else if (key === "storageFreeFactor" && v > 0) CONFIG.rules.storageFreeFactor = v;
      else if (/^min(Hyperv|Proxmox|Nutanix)$/.test(key) && v >= 1 && v <= 16) CONFIG.rules.minHosts[key.slice(3).toLowerCase()] = Math.round(v);
    });
    prices.forEach(function (r) {
      var id = PRICE_INPUTS[r[0]];
      if (id && good(r[2]) && r[2] > 0) document.getElementById(id).value = r[2];
    });
    var fresh = { host: {}, storage: {}, "switch": {} };
    kit.forEach(function (r) {
      var item = r[0], brand = String(r[1]).trim(), model = String(r[2]).trim();
      var price = good(r[3]) && good(r[4]) ? [r[3], r[4]] : null;
      if (!model) return;
      if (fresh[item] && brand) fresh[item][brand] = { model: model, price: price };
      else if (item === "adapter" || item === "disks") CONFIG.kit[item] = { model: model, price: price };
    });
    Object.keys(fresh).forEach(function (item) { CONFIG.kit[item] = fresh[item]; });
  }

  function done(message) {
    window.SETTINGS_STATUS = message;
    var form = document.getElementById("calc");
    form.dispatchEvent(new Event("input", { bubbles: true }));
    form.dispatchEvent(new Event("change", { bubbles: true }));
  }

  var source = window.SETTINGS_B64
    ? Promise.resolve(Uint8Array.from(atob(window.SETTINGS_B64), function (c) { return c.charCodeAt(0); }))
    : fetch("calculator-settings.xlsx", { cache: "no-cache" }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.arrayBuffer();
      }).then(function (b) { return new Uint8Array(b); });

  source.then(function (bytes) { apply(bytes); done("Figures loaded from calculator-settings.xlsx."); })
    .catch(function () { done("The spreadsheet could not be loaded, so built-in figures are in use."); });
})();
