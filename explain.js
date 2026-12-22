/* Yellow box for the team test view: why each question is asked and how answers are calculated.
   Keep this in step with app.js and planner.js. */
(function () {
  "use strict";
  window.explainStep = function (id) {
    var r = CONFIG.rules, spare = Math.round(r.spareRam * 100) + "%";
  var TEXT = {
    "1": ["Why we ask: your servers set what VMware and Windows bill you for, and how much the hosts can run.",
      "Cores you own = hosts × processors per host × cores per processor.",
      "Processors (sockets) = hosts × processors per host.",
      "Server make picks the suggested models. If the spreadsheet has no model for that make, we say our team will advise."],
    "2": ["Why we ask: this sets the licence cost of each option.",
      "VMware billed cores = sockets × the larger of 16 or cores per processor. With the 72-core tick, never below 72.",
      "VMware total = billed cores × package price per core × years. vSphere Express is instead one flat yearly price, up to 128 cores.",
      "Windows Server cores = hosts × the larger of 16 or (processors × the larger of 8 or cores). Cost = cores × (price per 16 cores ÷ 16), paid once.",
      "Hyper-V total = Windows Server cost, even if the Windows VMs box is unticked.",
      "Proxmox total = sockets × yearly support price × years, converted from euros.",
      "VMware and Proxmox add the Windows Server cost if you run Windows VMs. If you already own the licences, that cost is £0 in all three.",
      "Prices and exchange rates come from Edit price assumptions. Nutanix licences are not costed."],
    early: ["Saving shown = 1 − (cheaper of Hyper-V or Proxmox ÷ VMware), rounded to a whole percentage.",
      "At 90% or more we say “significantly”. At 0% or less we say VMware may be the lowest.",
      "Licences only: no hardware or migration costs."],
    "3": ["Why we ask: workloads decide whether you need more servers.",
      "RAM needed = RAM used × (1 + yearly growth) ^ years. Virtual CPUs grow the same way.",
      "New hosts = the smallest number that passes both tests below. New hosts match your existing ones.",
      "Move test: hosts left on VMware can run today's RAM and virtual CPUs while the new cluster is built.",
      "End test: with one host failed, RAM needed fits on the rest with " + spare + " spare, and no more than " + r.vcpuPerCore + " virtual CPUs per core.",
      "Minimum cluster: Hyper-V " + r.minHosts.hyperv + ", Proxmox " + r.minHosts.proxmox + ", Nutanix " + r.minHosts.nutanix + " hosts."],
    "4": ["Why we ask: this decides what can be reused.",
      "Existing SAN is reused only if it connects by iSCSI or Fibre Channel and free space is at least " + r.storageFreeFactor + " × used space.",
      "Otherwise add one storage array, sized at least used space × growth over the period.",
      "Nutanix: local disks in every host instead of a SAN.",
      "Add two switches and one adapter per host if storage is new, or the network is 1Gb or unknown.",
      "Models come from the server make chosen in step 1."],
    "5": ["Contact details are for follow-up only. They are not used in any calculation."],
    results: ["Licence figures use the step 2 formulas. The kit uses the rules below, with your answers.",
      "Kit price band = sum of (quantity × low price) to sum of (quantity × high price), from the spreadsheet. It shows “to be confirmed” if any price is missing."]
  };

    var box = document.getElementById("explain");
    box.hidden = false;
    box.innerHTML = "";
    var head = document.createElement("strong");
    head.textContent = "For the technical team: how this step works (draft rules)";
    box.appendChild(head);
    var lines = TEXT[id].slice();
    if (id === "results") {
      var working = Array.prototype.map.call(document.querySelectorAll("#workingList li"), function (li) { return li.textContent; });
      lines = lines.concat(working);
    }
    var ul = document.createElement("ul");
    lines.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    box.appendChild(ul);
    if (window.SETTINGS_STATUS) { var p = document.createElement("p"); p.textContent = window.SETTINGS_STATUS; box.appendChild(p); }
  };
})();
