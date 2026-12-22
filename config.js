/*
 * Settings, sizing rules and kit list. EVERY VALUE HERE IS A DRAFT for the technical team to check.
 * This file is public: never add cost prices or margins.
 */
var CONFIG = {
  // Lead capture. Paste the address of your form service (CRM or form handler) here.
  // While empty the page runs in TEST MODE: nothing is sent or stored.
  formEndpoint: "",
  privacyUrl: "",            // link to the privacy notice

  rules: {
    spareRam: 0.20,          // RAM kept free with one host failed
    vcpuPerCore: 4,          // maximum virtual CPUs per physical core
    storageFreeFactor: 1.2,  // free space needed to reuse a SAN, as a multiple of used space
    minHosts: { hyperv: 2, proxmox: 3, nutanix: 3 }
  },

  // Price band per unit in GBP, e.g. price: [1000, 1500]. null shows "to be confirmed".
  kit: {
    host: {
      HPE:    { model: "HPE ProLiant DL380 Gen10", price: null },
      Dell:   { model: "Dell PowerEdge R740", price: null },
      Lenovo: { model: "Lenovo ThinkSystem SR650", price: null }
    },
    storage: {
      HPE:    { model: "HPE 3PAR 8450", price: null },
      NetApp: { model: "NetApp AFF A220", price: null }
    },
    switch: {
      HPE:    { model: "HPE Aruba 3810M 10Gb", price: null },
      Cisco:  { model: "Cisco Nexus 10Gb (model to be confirmed)", price: null }
    },
    adapter: { model: "10Gb network adapter", price: null },
    disks:   { model: "Local disks for each host (sized by an architect)", price: null }
  }
};
if (typeof module !== "undefined") module.exports = CONFIG;
