export const seedCampaigns = [
  {
    id: "CMP-1001", title: "Andhra Pradesh Flood Relief", location: "Vijayawada, Andhra Pradesh",
    category: "Flood", organizer: "Helping Hands Foundation", verified: true, status: "Active",
    goal: 1200000, raised: 845000, spent: 510000, families: 840,
    description: "Food kits, safe drinking water, medicines and temporary shelter for families affected by flooding.",
    updates: ["1,200 food kits distributed", "Medical camp supported 340 people", "Temporary shelter arranged for 85 families"],
    expenses: [
      { label: "Food and water kits", amount: 220000, status: "Verified", receipt: "food-kits-receipt.pdf" },
      { label: "Medical supplies", amount: 175000, status: "Verified", receipt: "medical-supplies.pdf" },
      { label: "Temporary shelter", amount: 115000, status: "Pending review", receipt: "shelter-bills.pdf" }
    ]
  },
  {
    id: "CMP-1002", title: "Emergency Food & Shelter", location: "Guntur, Andhra Pradesh",
    category: "Emergency", organizer: "Community Care Network", verified: true, status: "Active",
    goal: 750000, raised: 486000, spent: 292000, families: 460,
    description: "Essential groceries, blankets and temporary accommodation for displaced families.",
    updates: ["460 family food packs delivered", "Two temporary relief centres supplied"],
    expenses: [
      { label: "Food supplies", amount: 190000, status: "Verified", receipt: "food-invoice.pdf" },
      { label: "Blankets", amount: 102000, status: "Verified", receipt: "blankets.pdf" }
    ]
  },
  {
    id: "CMP-1003", title: "Medical Aid for Families", location: "Eluru, Andhra Pradesh",
    category: "Medical", organizer: "Health First NGO", verified: true, status: "Active",
    goal: 500000, raised: 318000, spent: 146000, families: 320,
    description: "First aid, essential medicines and mobile medical support for affected communities.",
    updates: ["Mobile medical team visited 4 villages", "320 families received basic medical kits"],
    expenses: [{ label: "Medicine and first aid", amount: 146000, status: "Verified", receipt: "medical-bill.pdf" }]
  },
  {
    id: "CMP-1004", title: "Cyclone Recovery Support", location: "Machilipatnam, Andhra Pradesh",
    category: "Cyclone", organizer: "Coastal Relief Group", verified: true, status: "Active",
    goal: 900000, raised: 275000, spent: 85000, families: 190,
    description: "Emergency kits and recovery materials for coastal households after severe weather.",
    updates: ["Emergency kits delivered to 190 households"],
    expenses: [{ label: "Emergency kits", amount: 85000, status: "Verified", receipt: "kit-receipt.pdf" }]
  }
];

export const seedRequests = [
  {
    id: "REQ-2041", applicant: "Sita Community Volunteers", email: "sita@example.org",
    phone: "9876543210", title: "Village Clean Water Campaign",
    location: "NTR District, Andhra Pradesh", category: "Water", goal: 350000,
    reason: "Restore access to safe drinking water by supplying water cans and temporary filtration units.",
    document: "organization-registration.pdf", status: "Pending", date: "17 Nov 2026"
  },
  {
    id: "REQ-2042", applicant: "Green Hope Society", email: "greenhope@example.org",
    phone: "9123456780", title: "Post-Storm Roof Repair",
    location: "Krishna District, Andhra Pradesh", category: "Housing", goal: 600000,
    reason: "Provide tarpaulins and basic roof repair materials to vulnerable households.",
    document: "trust-certificate.pdf", status: "Pending", date: "16 Nov 2026"
  }
];
