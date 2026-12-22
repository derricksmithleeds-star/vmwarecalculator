/*
 * VMware licensing cost calculator (Renewtech)
 * Plain JavaScript, no dependencies. All figures are estimates.
 *
 * Licensing rules used:
 *  - VMware (vSphere Foundation / Cloud Foundation): every physical core is licensed,
 *    with a minimum of 16 cores per processor. Optional 72-core minimum per order.
 *  - vSphere Express: one fixed 128-core pack per customer, flat yearly price.
 *    Not available if you need more than 128 billed cores.
 *  - Windows Server Datacenter: all physical cores licensed, minimum 8 cores per
 *    processor and 16 cores per server. One-off licence (no Software Assurance).
 *    Hyper-V comes with it, so it is the whole cost of the Hyper-V option.
 *  - Proxmox VE: free software; optional support is priced per processor (socket) per year.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  function num(id, fallback) {
    var v = parseFloat($(id).value);
    return isFinite(v) && v >= 0 ? v : fallback;
  }

  function int(id, min, max, fallback) {
    var v = parseInt($(id).value, 10);
    if (!isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, v));
  }

  function readInputs() {
    return {
      hosts: int("hosts", 1, 500, 1),
      cpus: int("cpus", 1, 8, 1),
      cores: int("cores", 1, 256, 1),
      edition: $("vmwareEdition").value,
      proxmoxLevel: $("proxmoxLevel").value,
      years: parseInt($("years").value, 10) || 3,
      currency: $("currency").value,
      windows: $("windowsGuests").checked,
      haveWin: $("haveWin").checked,
      min72: $("min72").checked,
      price: {
        vvf: num("pVvf", 150),
        vcf: num("pVcf", 350),
        express: num("pExpress", 9600),
        win16: num("pWin", 6771),
        pxBasic: num("pPxBasic", 370),
        pxStandard: num("pPxStandard", 550),
        pxPremium: num("pPxPremium", 1100)
      },
      fx: { GBP: num("fxGbp", 0.76), EUR: num("fxEur", 0.87), USD: 1 }
    };
  }

  function calculate(i) {
    var sockets = i.hosts * i.cpus;
    var owned = sockets * i.cores;

    // VMware billed cores (per-core editions)
    var perCpu = Math.max(16, i.cores);
    var billedPerCore = sockets * perCpu;
    if (i.min72) billedPerCore = Math.max(72, billedPerCore);

    var vmware = { available: true, billed: billedPerCore, yearlyUsd: 0, sub: "" };
    if (i.edition === "express") {
      vmware.sub = "vSphere Express";
      vmware.billed = 128;
      if (billedPerCore > 128) {
        vmware.available = false;
      } else {
        vmware.yearlyUsd = i.price.express;
      }
    } else if (i.edition === "vcf") {
      vmware.sub = "Cloud Foundation";
      vmware.yearlyUsd = billedPerCore * i.price.vcf;
    } else {
      vmware.sub = "vSphere Foundation";
      vmware.yearlyUsd = billedPerCore * i.price.vvf;
    }

    // Windows Server Datacenter (one-off)
    var winCoresPerHost = Math.max(16, i.cpus * Math.max(8, i.cores));
    var winCores = i.hosts * winCoresPerHost;
    var windowsUsd = winCores * (i.price.win16 / 16);

    // Proxmox support (EUR per socket per year)
    var pxRate = { basic: i.price.pxBasic, standard: i.price.pxStandard, premium: i.price.pxPremium }[i.proxmoxLevel];
    var proxmoxYearlyEur = sockets * pxRate;

    if (i.haveWin) windowsUsd = 0;
    var winInTotal = i.windows ? windowsUsd : 0;

    return {
      sockets: sockets,
      owned: owned,
      vmware: vmware,
      winCores: winCores,
      // totals in USD (Proxmox converted from EUR)
      totalVmwareUsd: vmware.available ? vmware.yearlyUsd * i.years + winInTotal : null,
      totalHypervUsd: windowsUsd, // Hyper-V needs Datacenter licences regardless
      totalProxmoxUsd: (proxmoxYearlyEur / i.fx.EUR) * i.years + winInTotal
    };
  }

  function money(usd, i) {
    if (usd === null) return "Not available";
    var value = usd * i.fx[i.currency];
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: i.currency, maximumFractionDigits: 0 }).format(value);
  }

  function plural(n, word) { return n.toLocaleString("en-GB") + " " + word + (n === 1 ? "" : "s"); }

  function deltaText(el, total, base) {
    el.className = "delta";
    if (base === null || total === null) { el.textContent = ""; return; }
    if (base === 0) { el.textContent = ""; return; }
    var pct = Math.round((1 - total / base) * 100);
    if (pct > 0) { el.textContent = pct + "% less than VMware"; el.classList.add("save"); }
    else if (pct < 0) { el.textContent = Math.abs(pct) + "% more than VMware"; el.classList.add("more"); }
    else { el.textContent = "About the same as VMware"; }
  }

  function render() {
    var i = readInputs();
    var r = calculate(i);
    var yrs = i.years === 1 ? "1 year" : i.years + " years";
    window.lastCalc = r;

    // Cores panel
    var billed = r.vmware.billed;
    $("ownedCores").textContent = r.owned.toLocaleString("en-GB");
    $("billedCores").textContent = billed.toLocaleString("en-GB");
    var unused = Math.max(0, billed - r.owned);
    $("paidUnused").textContent = unused.toLocaleString("en-GB");
    var share = billed > 0 ? Math.min(100, (r.owned / billed) * 100) : 100;
    $("coreBarOwned").style.width = share + "%";
    $("coreBar").setAttribute("aria-label", "You own " + r.owned + " of the " + billed + " cores VMware bills for");
    var note = $("coreNote");
    note.innerHTML = "";
    var k1 = document.createElement("span"); k1.className = "key"; k1.style.background = "var(--navy)";
    var k2 = document.createElement("span"); k2.className = "key"; k2.style.background = "var(--yellow)";
    note.appendChild(k1);
    note.appendChild(document.createTextNode("Cores you own   "));
    note.appendChild(k2);
    var msg = unused > 0
      ? "Cores you pay for but don’t have. You own " + Math.round(share) + "% of what you’re billed for."
      : "Cores you pay for but don’t have: none. Your processors are above VMware’s minimums.";
    if (i.edition === "express" && !r.vmware.available) {
      msg = "vSphere Express covers up to 128 cores. Your setup needs more, so choose another package.";
    }
    note.appendChild(document.createTextNode(msg));

    // Cards
    $("vmwareSub").textContent = r.vmware.sub + (i.windows ? " + Windows Server" : "");
    $("proxmoxSub").textContent = (i.proxmoxLevel.charAt(0).toUpperCase() + i.proxmoxLevel.slice(1)) + " support" + (i.windows ? " + Windows Server" : "");
    $("totVmware").textContent = money(r.totalVmwareUsd, i);
    $("totHyperv").textContent = money(r.totalHypervUsd, i);
    $("totProxmox").textContent = money(r.totalProxmoxUsd, i);
    $("yrVmware").textContent = r.totalVmwareUsd === null ? "" : "over " + yrs;
    $("yrHyperv").textContent = i.haveWin ? "Using Windows Server licences you already own" : "Windows Server Datacenter, " + plural(r.winCores, "core") + " licensed";
    $("yrProxmox").textContent = "over " + yrs + ", " + plural(r.sockets, "processor");
    deltaText($("deltaHyperv"), r.totalHypervUsd, r.totalVmwareUsd);
    deltaText($("deltaProxmox"), r.totalProxmoxUsd, r.totalVmwareUsd);

    // Chart
    $("chartTitle").textContent = "Licence cost over " + yrs;
    var rows = [
      { label: "VMware", value: r.totalVmwareUsd, color: "var(--navy)", text: "#FFFFFF" },
      { label: "Hyper-V", value: r.totalHypervUsd, color: "var(--green)", text: "var(--ink)" },
      { label: "Proxmox VE", value: r.totalProxmoxUsd, color: "var(--mint)", text: "var(--ink)" }
    ];
    var max = Math.max.apply(null, rows.map(function (x) { return x.value || 0; })) || 1;
    var chart = $("chart");
    chart.innerHTML = "";
    rows.forEach(function (row) {
      var wrap = document.createElement("div"); wrap.className = "chart-row";
      var lab = document.createElement("span"); lab.className = "chart-label"; lab.textContent = row.label;
      var track = document.createElement("div"); track.className = "chart-track";
      var fill = document.createElement("div"); fill.className = "chart-fill";
      var pct = row.value === null ? 0 : (row.value / max) * 100;
      fill.style.width = pct + "%";
      fill.style.background = row.color;
      var val = document.createElement("span"); val.className = "chart-value";
      val.textContent = money(row.value, i);
      // put the label inside wide bars, outside narrow ones
      if (pct > 45) { val.style.right = (100 - pct) + "%"; val.style.color = row.text; }
      else { val.style.left = pct + "%"; val.style.color = "var(--ink)"; }
      track.appendChild(fill); track.appendChild(val);
      wrap.appendChild(lab); wrap.appendChild(track);
      chart.appendChild(wrap);
    });
  }

  var form = $("calc");
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  render();
})();
