/* Kit estimate for a staged migration. Pure logic, no page access. Rules come from config.js. */
(function (root) {
  "use strict";
  var NAMES = { hyperv: "Microsoft Hyper-V", proxmox: "Proxmox VE", nutanix: "Nutanix AHV" };

  function plan(d, cfg) {
    var rules = cfg.rules, working = [], notes = [];
    if (!(d.ramPerHost > 0) || !(d.ramUsed > 0)) return { ready: false };

    var factor = Math.pow(1 + d.growth, d.years);
    var ramLater = d.ramUsed * factor;
    var vcpuLater = d.vcpus > 0 ? d.vcpus * factor : 0;
    var coresPerHost = d.cpus * d.cores;
    var minHosts = rules.minHosts[d.target];
    working.push("RAM needed after " + d.years + " year(s): " + d.ramUsed + " GB x " + factor.toFixed(2) + " = " + Math.ceil(ramLater) + " GB");

    function cpuOk(vcpu, hosts) { return !vcpu || vcpu <= hosts * coresPerHost * rules.vcpuPerCore; }
    // During the move: hosts left on VMware must still run today's load.
    function moveOk(extra) {
      var left = d.hosts - Math.max(0, minHosts - extra);
      if (left === d.hosts) return true; // no host is taken from VMware
      return left >= 1 && d.ramUsed <= left * d.ramPerHost && cpuOk(d.vcpus, left);
    }
    // At the end: one host can fail and the rest carry the grown load with spare RAM.
    function endOk(extra) {
      var n = d.hosts + extra;
      return n >= minHosts && ramLater <= (n - 1) * d.ramPerHost * (1 - rules.spareRam) && cpuOk(vcpuLater, n - 1);
    }
    var extra = 0;
    while (extra < 1000 && !(moveOk(extra) && endOk(extra))) extra++;
    if (extra >= 1000) return { ready: false };
    var totalHosts = d.hosts + extra;
    working.push("New hosts: " + extra + " (smallest number that passes both the migration and end-state tests, minimum cluster " + minHosts + ")");
    if (!d.vcpus) notes.push("CPU capacity was not checked because virtual CPUs were left blank.");
    else working.push("Virtual CPUs per core with one host failed: " + (vcpuLater / ((totalHosts - 1) * coresPerHost)).toFixed(1) + " (limit " + rules.vcpuPerCore + ")");

    var brand = d.brand, items = [];
    var LABEL = { host: "server", storage: "storage", "switch": "switches" };
    function pick(group) {
      return cfg.kit[group][brand] || { model: (brand === "Other" ? "Suitable" : brand) + " " + LABEL[group] + " (our team will advise)", price: null };
    }
    function add(qty, kit, why) { if (qty > 0) items.push({ qty: qty, model: kit.model, price: kit.price, why: why }); }

    add(extra, pick("host"), "New host(s) so the move can happen in stages");

    var slow = d.network !== "10" && d.network !== "25";
    var newStorage = false, reuse = [];
    if (d.target === "nutanix") {
      add(totalHosts, cfg.kit.disks, "Nutanix normally uses disks inside each host");
      notes.push("An architect must confirm that any existing or refurbished server is supported by Nutanix.");
      working.push("Storage: local disks, because the target is Nutanix AHV");
    } else {
      var shareable = d.storageType === "san" && (d.connection === "iscsi" || d.connection === "fc");
      var roomy = d.free >= d.used * rules.storageFreeFactor;
      if (d.storageType === "san" && d.connection === "unsure") notes.push("Check how your storage connects. We have assumed new storage is needed.");
      newStorage = !(shareable && roomy);
      working.push("Storage reuse: connection " + (shareable ? "passes" : "fails") + ", free space " + (roomy ? "passes" : "fails") + " (" + d.free + " TB free, " + (d.used * rules.storageFreeFactor).toFixed(1) + " TB needed)");
      if (newStorage) {
        add(1, pick("storage"), "Separate storage, about " + Math.ceil(d.used * factor) + " TB usable or more");
      } else {
        reuse.push("Your existing SAN");
        if (d.connection === "fc") notes.push("New hosts will need Fibre Channel adapters. An architect will confirm these.");
      }
    }

    var needNetwork = newStorage || slow;
    if (needNetwork) {
      add(2, pick("switch"), "Two switches, so one failure does not cut off storage or hosts");
      add(totalHosts, cfg.kit.adapter, "One per host");
    } else {
      reuse.push("Your existing network, subject to spare ports");
    }
    reuse.unshift("Your " + d.hosts + " existing host(s), rebuilt one at a time, subject to compatibility");

    var first = Math.max(0, minHosts - extra);
    var stages = [];
    if (newStorage) stages.push("Install the new storage and network alongside VMware.");
    if (first > 0) stages.push("Move VMs off " + first + " existing host(s) and rebuild " + (first > 1 ? "them" : "it") + " for " + NAMES[d.target] + ", out of hours.");
    stages.push("Build and test a " + minHosts + "-host " + NAMES[d.target] + " cluster before moving production.");
    stages.push("Move VMs across in groups.");
    if (d.hosts - first > 0) stages.push("Rebuild each remaining VMware host as it empties and add it to the cluster.");

    var priced = items.length > 0 && items.every(function (x) { return x.price; });
    var band = priced ? items.reduce(function (s, x) { return [s[0] + x.qty * x.price[0], s[1] + x.qty * x.price[1]]; }, [0, 0]) : null;
    return { ready: true, target: NAMES[d.target], extra: extra, items: items, reuse: reuse, stages: stages, notes: notes, working: working, band: band };
  }

  root.planMigration = plan;
  if (typeof module !== "undefined") module.exports = plan;
})(typeof window !== "undefined" ? window : globalThis);
