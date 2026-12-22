/* Contact gate and kit results. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var unlocked = false;
  var internal = /[?&]internal=1\b/.test(location.search);

  function val(id) { return $(id).value; }
  function n(id) { var v = parseFloat(val(id)); return isFinite(v) && v >= 0 ? v : 0; }

  function answers() {
    var out = {};
    Array.prototype.forEach.call($("calc").elements, function (el) {
      if (el.id) out[el.id] = el.type === "checkbox" ? el.checked : el.value;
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

  function show() {
    $("gate").hidden = unlocked;
    $("resultsBody").hidden = !unlocked;
    $("testMode").hidden = !!CONFIG.formEndpoint;
    renderKit();
  }

  $("lead").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = e.target;
    if (!form.reportValidity()) return;
    var done = function () { unlocked = true; show(); $("resultsBody").scrollIntoView({ behavior: "smooth" }); };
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
  $("calc").addEventListener("input", renderKit);
  $("calc").addEventListener("change", renderKit);
  show();
})();
