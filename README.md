# Renewtech VMware licensing cost calculator

A small, dependency-free web page that estimates what a business pays for VMware after Broadcom's licensing changes, and compares it with Microsoft Hyper-V and Proxmox VE. Part of the **Count Your Cores** campaign.

## What it does

- Works out how many cores you own and how many VMware bills you for (minimum 16 cores per processor, optional 72-core order minimum, or the 128-core vSphere Express pack).
- Compares the software licence cost of VMware, Hyper-V (Windows Server Datacenter) and Proxmox VE over 1, 3 or 5 years.
- Shows results in GBP, EUR or USD.
- Every price is editable under **Edit price assumptions**.

## Migration planner (draft, needs technical sign-off)

- One step on screen at a time: servers, VMware and licences, early result (a percentage only), workloads, storage and network, contact details, results.
- Figures, chart and kit appear only after contact details.
- The planner estimates kit, reuse and migration stages for Hyper-V, Proxmox VE or Nutanix AHV.
- Sizing rules, models and price bands are in `config.js`. All are drafts. No prices are set yet.
- **Lead capture is off** until `formEndpoint` is set in `config.js`. Until then nothing is sent or stored.
- Add `?internal=1` to the address for the team test view: pre-filled test answers and a yellow box explaining each step (`explain.js`). This only hides it; it is not secure.
- The repository is public, so never add cost prices or margins.

How new hosts are counted: the smallest number where (1) the hosts left on VMware can run today's load while the new cluster is built, and (2) after growth, the final cluster can lose a host and keep the spare RAM set in `config.js`. New hosts are assumed to match existing ones.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page |
| `styles.css` | Renewtech colours, Maven Pro font and layout |
| `app.js` | Licence cost calculations |
| `config.js` | Sizing rules, kit list, price bands, form address |
| `planner.js` | Kit estimate logic |
| `leads.js` | Contact form and kit results |
| `assets/` | Renewtech logos |

## Publish on GitHub Pages

1. Create a new repository and upload all the files, keeping the `assets` folder.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
3. The calculator will be live at `https://<your-org>.github.io/<repo-name>/` within a few minutes.

To embed it on the Renewtech website, use an iframe pointing at that address.

## Before you publish: check these

- **Prices.** Defaults are estimates as of November 2026 and live in `index.html` (the `value` of each input under *Edit price assumptions*):
  - vSphere Foundation: $150 per core per year (published 2026 reseller quotes ran from about $117 to $196)
  - VMware Cloud Foundation: $350 per core per year (approximate list price)
  - vSphere Express: $9,600 per year for one 128-core pack
  - Windows Server 2025 Datacenter: $6,771 per 16 cores (US list price, one-off)
  - Proxmox VE support: €370 / €550 / €1,100 per processor per year (Basic / Standard / Premium)
- **Exchange rates.** £0.76 and €0.87 per $1. Update them to current rates.
- **Links.** The logo links to `https://www.renewtech.com` and the button to `https://www.renewtech.com/contact`. Change them to the right pages (for example the campaign landing page with tracking parameters).
- **Professional Services sign-off** on the licensing rules and wording.

## Notes

- Software licence costs only: no hardware, backup software, migration work or training.
- Windows Server Datacenter is included in every total when Windows Server virtual machines are selected, because it's needed on any platform.
- Fonts load from Google Fonts; the page falls back to Arial if they're blocked.
