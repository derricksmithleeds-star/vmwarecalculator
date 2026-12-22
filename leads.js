/* Contact gate and kit results. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var unlocked = false;
  var internal = !!window.FORCE_INTERNAL || /[?&]internal=1\b/.test(location.search);

  function val(id) {
    if (id === "brand") { var c = document.querySelector('input[name="brand"]:checked'); return c ? c.value : "Other"; }
    return $(id).value;
  }
  function n(id) { var v = parseFloat(val(id)); return isFinite(v) && v >= 0 ? v : 0; }

  function answers() {
    var out = {};
    Array.prototype.forEach.call($("calc").elements, function (el) {
      if (el.type === "radio") { if (el.checked) out[el.name] = el.value; }
      else if (el.id) out[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    return out;
  }

  function list(id, rows) {
    var el = $(id); el.innerHTML = "";
    rows.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; el.appendChild(li); });
  }

  function renderKit() {
    var p = window.planMigration({
      hosts: Math.max(1, n("hosts")), cpus: Math.max(1, n("cpus")), cores: Math.max(1, n("cores")),
      years: n("years") || 3, target: val("target"), ramPerHost: n("ramPerHost"), ramUsed: n("ramUsed"),
      vcpus: n("vcpus"), growth: n("growth"), storageType: val("storageType"), connection: val("connection"),
      used: n("used"), free: n("free"), network: val("network"), brand: val("brand")
    }, CONFIG);
    var storageKnown = val("target") === "nutanix" || val("used") !== "";
    var ready = p.ready && storageKnown;
    $("kitEmpty").hidden = ready;
    $("kitBody").hidden = !ready;
    if (!ready) return;
    $("kitTitle").textContent = "Kit you are likely to need for " + p.target;
    list("kitItems", p.items.map(function (x) { return x.qty + " x " + x.model + ": " + x.why; }));
    if (!p.items.length) list("kitItems", ["No new hardware identified. Our team should confirm this."]);
    list("kitReuse", p.reuse);
    list("kitStages", p.stages);
    list("kitNotes", p.notes);
    var gbp = function (v) { return "£" + Math.round(v).toLocaleString("en-GB"); };
    $("kitBand").textContent = !p.items.length ? "–" : p.band ? gbp(p.band[0]) + " to " + gbp(p.band[1]) + " excl. VAT" : "To be confirmed by our team";
    $("working").hidden = !internal;
    if (internal) list("workingList", p.working);
  }

  var ORDER = ["1", "2", "early", "3", "4", "5", "results"];
  var LABELS = { "1": "Step 1 of 5: your servers", "2": "Step 2 of 5: VMware and licences", early: "Your early result",
    "3": "Step 3 of 5: your workloads", "4": "Step 4 of 5: storage and network", "5": "Step 5 of 5: your details", results: "Complete" };
  var DONE = { "1": 10, "2": 25, early: 40, "3": 55, "4": 70, "5": 85, results: 100 };
  var current = "1";

  function stepEl(id) { return document.querySelector('.step[data-step="' + id + '"]'); }

  function teaser() {
    var r = window.lastCalc;
    var title = "Here is how your licensing looks", text = "Choose a different VMware package to compare costs: this one does not cover your number of cores.";
    if (r && r.totalVmwareUsd) {
      var pct = Math.round((1 - Math.min(r.totalHypervUsd, r.totalProxmoxUsd) / r.totalVmwareUsd) * 100);
      if (pct >= 90) { title = "You could cut your licence costs significantly"; }
      else if (pct > 0) { title = "You could pay up to " + pct + "% less for licences"; }
      else { title = "VMware may be your lowest licence cost"; }
      text = "Based on software licences only. Tell us about your workloads to see the full comparison and the equipment you would need.";
    }
    $("teaserTitle").textContent = title;
    $("teaserText").textContent = text;
  }

  // Fields that only matter for some setups.
  function adjust() {
    var san = val("storageType") === "san", nutanix = val("target") === "nutanix";
    $("connection").closest(".field").hidden = !san;
    $("free").closest(".field").hidden = !san || nutanix;
    $("free").required = san && !nutanix;
  }

  function go(id, moveFocus) {
    if (id === "5" && unlocked) id = "results";
    current = id;
    ORDER.forEach(function (s) { stepEl(s).hidden = s !== id; });
    $("progressText").textContent = LABELS[id];
    $("progressFill").style.width = DONE[id] + "%";
    $("testMode").hidden = !!CONFIG.formEndpoint;
    document.querySelector(".hero .lead").hidden = id !== "1";
    adjust();
    if (id === "early") teaser();
    if (id === "results") renderKit();
    if (internal) window.explainStep(id);
    if (moveFocus) {
      var h = stepEl(id).querySelector("h2");
      if (h) h.focus({ preventScroll: true });
      $("wizard").scrollIntoView();
    }
  }

  function valid() {
    var fields = stepEl(current).querySelectorAll("input, select");
    for (var k = 0; k < fields.length; k++) {
      if (!fields[k].closest("[hidden]") && !fields[k].reportValidity()) return false;
    }
    return true;
  }

  function next() { if (valid()) go(ORDER[ORDER.indexOf(current) + 1], true); }

  Array.prototype.forEach.call(document.querySelectorAll("[data-next]"), function (b) { b.addEventListener("click", next); });
  Array.prototype.forEach.call(document.querySelectorAll("[data-back]"), function (b) {
    b.addEventListener("click", function () { go(ORDER[ORDER.indexOf(current) - 1], true); });
  });
  $("calc").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); next(); }
  });
  $("editAnswers").addEventListener("click", function () { go("1", true); });

  $("lead").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = e.target;
    if (!form.reportValidity()) return;
    var done = function () { unlocked = true; go("results", true); };
    if (!CONFIG.formEndpoint) { done(); return; }
    var button = $("leadButton"), error = $("leadError");
    button.disabled = true; error.textContent = "";
    fetch(CONFIG.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ name: val("leadName"), email: val("leadEmail"), company: val("leadCompany"), phone: val("leadPhone"), answers: answers() })
    }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      done();
    }).catch(function () {
      error.textContent = "Sorry, that did not send. Please try again.";
    }).then(function () { button.disabled = false; });
  });

  if (CONFIG.privacyUrl) {
    var a = document.createElement("a"); a.href = CONFIG.privacyUrl; a.textContent = "Read our privacy notice.";
    $("privacy").textContent = ""; $("privacy").appendChild(a);
  }
  $("calc").addEventListener("change", adjust);
  // Team test view: pre-filled answers so the steps can be clicked through.
  if (internal) {
    var test = { ramPerHost: "512", ramUsed: "900", vcpus: "150", used: "20", free: "10", connection: "sas" };
    if (!CONFIG.formEndpoint) { test.leadName = "Test User"; test.leadEmail = "test@example.com"; test.leadCompany = "Example Ltd"; test.leadPhone = "01234 567890"; }
    Object.keys(test).forEach(function (id) { $(id).value = test[id]; });
    document.querySelector('input[name="brand"][value="HPE"]').checked = true;
  }
  ["input", "change"].forEach(function (type) {
    $("calc").addEventListener(type, function () { if (internal) window.explainStep(current); });
  });
  go("1", false);
})();
