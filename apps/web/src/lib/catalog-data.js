import {
  pdfBrandProfiles,
  pdfProducts
} from "./pdf-catalog-data";
import { resolveCatalogLinks } from "./catalog-assets";
import { buildProductPricing } from "./product-pricing";
import {
  uploadedBrandProfiles,
  uploadedProducts
} from "./uploaded-product-data";
import productImageOverrides from "./product-image-overrides.json";
import { getProductImageWarnings } from "./product-image-validation";

const categories = [
  {
    slug: "machinery-equipment",
    name: "Cleaning Machinery & Equipment",
    summary: "Wet and dry vacuum cleaners, rotary polishers, scrubber systems, and floor machine consumables.",
    description: "Heavy-duty machine systems for factories, hotels, hospitals, engineering plants, and large commercial facilities requiring operator-ready cleaning equipment.",
    industries: ["Hospitality", "Healthcare", "Manufacturing", "Retail"],
    highlights: ["AMC support", "Operator training", "Pad and spare support"],
    productCount: 38
  },
  {
    slug: "chemical-products",
    name: "Industrial & Commercial Chemicals",
    summary: "Floor care, washroom hygiene, degreasers, detergents, hand hygiene, and institutional laundry chemistry.",
    description: "Commercial and industrial chemical programs with GST billing, bulk ordering, documentation support, and recurring supply planning.",
    industries: ["Manufacturing", "Institutional Laundry", "Retail", "Healthcare"],
    highlights: ["MSDS ready", "Bulk drums", "Contract pricing"],
    productCount: 96
  },
  {
    slug: "food-grade-chemicals",
    name: "Food Grade Hygiene Chemicals",
    summary: "Food and beverage safe sanitation chemicals for kitchens, processing units, and service operations.",
    description: "Food-contact cleaning lines for hospitality kitchens, beverage counters, commissaries, and industrial food environments.",
    industries: ["Hospitality", "Food Service", "Food Processing"],
    highlights: ["Kitchen sanitation", "CIP programs", "Audit support"],
    productCount: 28
  },
  {
    slug: "paper-hygiene",
    name: "Paper & Hygiene Consumables",
    summary: "Toilet rolls, hand towels, tissues, jumbo rolls, and dispenser-compatible paper programs.",
    description: "Recurring washroom and kitchen paper programs for hospitals, hotels, offices, schools, and production units.",
    industries: ["Corporate", "Healthcare", "Hospitality", "Education"],
    highlights: ["Recurring purchase plans", "Dispenser matching", "Bulk packaging"],
    productCount: 44
  },
  {
    slug: "cloth-wiping",
    name: "Microfiber, Cloth & Wiping Solutions",
    summary: "Microfiber cloths, dusters, kitchen towels, swabs, spunlace wipes, and utility wiping materials.",
    description: "Task-specific wiping systems for hygiene zoning, housekeeping teams, production cleanup, and utility wiping programs.",
    industries: ["Hospitality", "Healthcare", "Food Service", "Manufacturing"],
    highlights: ["Color coding", "Lint control", "High absorption"],
    productCount: 24
  },
  {
    slug: "brushware-tools",
    name: "Brushware & Floor Tools",
    summary: "Brooms, toilet brushes, mops, squeegees, dust pans, floor sweepers, and janitorial accessories.",
    description: "Operational janitorial essentials for housekeeping departments, facility teams, hospitality, and industrial cleaning shifts.",
    industries: ["Retail", "Hospitality", "Healthcare", "Facility Management"],
    highlights: ["Color coded kits", "Long handle tools", "Daily cleaning packs"],
    productCount: 120
  },
  {
    slug: "dispensers-washroom",
    name: "Dispensers & Washroom Systems",
    summary: "Soap dispensers, paper towel dispensers, pedal bins, wall hardware, and hand dryer solutions.",
    description: "Washroom upgrade packages with durable hardware, serviceable refills, and hygiene traffic planning for institutions and commercial premises.",
    industries: ["Corporate", "Healthcare", "Hospitality", "Retail"],
    highlights: ["Wall mounted systems", "Refill programs", "Washroom retrofits"],
    productCount: 36
  },
  {
    slug: "ppe-safety",
    name: "PPE & Safety Supplies",
    summary: "Gloves, head protection, and task-ready safety consumables for hygiene and maintenance teams.",
    description: "Operational safety consumables for chemical handling, janitorial work, industrial housekeeping, and maintenance crews.",
    industries: ["Manufacturing", "Healthcare", "Hospitality", "Warehousing"],
    highlights: ["Chemical handling PPE", "Compliance packs", "Shift issue planning"],
    productCount: 20
  },
  {
    slug: "waste-management-liners",
    name: "Waste Management & Garbage Bags",
    summary: "Garbage bags, oxo-biodegradable liners, dustbin fitment sizes, and waste-handling consumables.",
    description: "Waste-collection and bin-lining supplies for hotels, hospitals, offices, kitchens, homes, and institutional housekeeping teams.",
    industries: ["Healthcare", "Hospitality", "Corporate", "Facility Management"],
    highlights: ["Tear proof", "Leak resistant", "Color coded options"],
    productCount: 18
  },
  {
    slug: "air-care-pest-control",
    name: "Air Care & Pest Control",
    summary: "Air fresheners, room freshener sprays, automatic fragrance systems, and insect-control essentials.",
    description: "Facility-facing air care and pest-control lines for washrooms, lobbies, front offices, housekeeping zones, and public spaces.",
    industries: ["Hospitality", "Corporate", "Retail", "Healthcare"],
    highlights: ["Passive air care", "Automatic dispensers", "Mosquito control"],
    productCount: 22
  },
  {
    slug: "hospitality-amenities",
    name: "Hospitality Amenities & Grooming Kits",
    summary: "Grooming kits, deodorants, soaps, shaving items, and guest-facing personal care lines.",
    description: "Hospitality support and gifting lines for guest welcome kits, executive gifting, travel kits, and amenity supply programs.",
    industries: ["Hospitality", "Corporate Gifting", "Institutional Welcome Kits"],
    highlights: ["Gift kits", "Travel pack formats", "Institutional supply"],
    productCount: 30
  }
];
const brandProfiles = [
  {
    slug: "bhavy-traders",
    name: "Bhavy Traders",
    logoPath: "/brand/bhavy-traders-logo.png",
    summary: "In-house institutional cleaning, laundry, safety, and facility supply lines for recurring commercial buyers.",
    categorySlugs: ["chemical-products", "ppe-safety"],
    productSlugs: ["bhavy-laundry-detergent-plus", "nitrile-safety-gloves-blue"],
    catalogLinks: []
  },
  {
    slug: "diversey",
    name: "Diversey",
    logoPath: "/brands/diversey.png",
    summary: "Global hygiene and cleaning chemistry brand used across institutional, kitchen, and facility cleaning programs.",
    categorySlugs: ["chemical-products", "food-grade-chemicals"],
    productSlugs: ["diversey-suma-san-d6-10"],
    catalogLinks: []
  },
  {
    slug: "taski",
    name: "TASKI",
    logoPath: "/brands/taski.png",
    summary: "Professional floor-care machinery and maintenance systems for commercial and institutional sites.",
    categorySlugs: ["machinery-equipment"],
    productSlugs: ["taski-ergodisc-floor-polisher"],
    catalogLinks: []
  },
  {
    slug: "schevaran",
    name: "Schevaran",
    logoPath: "/brands/schevaran.png",
    summary: "Commercial cleaning equipment line supporting vacuum systems and professional housekeeping operations.",
    categorySlugs: ["machinery-equipment"],
    productSlugs: ["schevaran-wet-dry-vacuum"],
    catalogLinks: []
  },
  {
    slug: "3m",
    name: "3M",
    logoPath: "/brands/3m.png",
    summary: "Floor-care consumables and professional maintenance accessories aligned to machine-based cleaning programs.",
    categorySlugs: ["machinery-equipment"],
    productSlugs: ["3m-floor-pad-red-17"],
    catalogLinks: []
  },
  {
    slug: "unger",
    name: "Unger",
    logoPath: "/brands/unger.png",
    summary: "Professional glass-cleaning and janitorial tool systems for facility, hotel, and retail operations.",
    categorySlugs: ["brushware-tools"],
    productSlugs: ["unger-window-cleaning-kit"],
    catalogLinks: []
  },
  {
    slug: "saraya",
    name: "Saraya",
    logoPath: "/brands/saraya-mystair.png",
    summary: "Touch-free hygiene hardware and washroom system solutions for healthcare and food-service environments.",
    categorySlugs: ["dispensers-washroom", "chemical-products"],
    productSlugs: ["saraya-no-touch-soap-dispenser"],
    catalogLinks: []
  },
  {
    slug: "dettol",
    name: "Dettol",
    logoPath: "/brands/dettol.png",
    summary: "High-recognition hand hygiene and sanitation line for institutions, clinics, and public facilities.",
    categorySlugs: ["chemical-products"],
    productSlugs: ["dettol-hand-sanitizer-5l"],
    catalogLinks: []
  },
  {
    slug: "real",
    name: "Real",
    logoPath: "/brands/real.png",
    summary: "Washroom paper and hand-drying consumables for recurring institutional purchase cycles.",
    categorySlugs: ["paper-hygiene"],
    productSlugs: ["real-premium-jumbo-roll", "real-premium-hand-towel-roll"],
    catalogLinks: []
  },
  {
    slug: "gala",
    name: "Gala",
    logoPath: "/brands/gala.png",
    summary: "Housekeeping and janitorial operations brand for trolleys and utility cleaning tools.",
    categorySlugs: ["brushware-tools"],
    productSlugs: ["gala-janitorial-trolley-xl"],
    catalogLinks: []
  },
  {
    slug: "aristo",
    name: "Aristo",
    logoPath: "/brands/aristo.png",
    summary: "Waste-handling and washroom hardware brand for pedal bins and institutional hygiene infrastructure.",
    categorySlugs: ["dispensers-washroom", "waste-management-liners"],
    productSlugs: ["aristo-pedal-bin-120l"],
    catalogLinks: []
  },
  {
    slug: "hygiene-fresh",
    name: "Hygiene Fresh",
    logoPath: "/brands/hygiene-fresh.png",
    summary: "Commercial washroom systems focused on dryer hardware and traffic-facing hygiene touchpoints.",
    categorySlugs: ["dispensers-washroom"],
    productSlugs: ["hygiene-fresh-hand-dryer-pro"],
    catalogLinks: []
  },
  {
    slug: "godrej",
    name: "Godrej",
    logoPath: "/brands/godrej.png",
    summary: "Consumer products portfolio relevant to air care, pest control, and institutional amenity requirements.",
    categorySlugs: ["air-care-pest-control", "hospitality-amenities"],
    productSlugs: ["godrej-hit-mosquito-fly-killer"],
    catalogLinks: [
      { label: "Download Godrej Brochure", href: "/catalogs/godrej-brochure.pdf" },
      { label: "Download Godrej Catalog", href: "/catalogs/godrej-catalog.pdf" }
    ]
  },
  {
    slug: "godrej-aer",
    name: "Godrej aer",
    logoPath: "/brands/godrej-aer.svg",
    summary: "Air-care product line covering passive fragrance formats, spray cans, click systems, and automatic fragrance machines.",
    categorySlugs: ["air-care-pest-control"],
    productSlugs: [
      "godrej-aer-spray-room-freshener",
      "godrej-aer-power-pocket",
      "godrej-aer-matic-machine"
    ],
    catalogLinks: [
      { label: "Download Godrej aer Range", href: "/catalogs/godrej-brochure.pdf" },
      { label: "Download aer Product Catalog", href: "/catalogs/godrej-catalog.pdf" }
    ]
  },
  {
    slug: "hit",
    name: "HIT",
    summary: "Mosquito and flying insect control line for utility areas, staff zones, and facility maintenance stock.",
    categorySlugs: ["air-care-pest-control"],
    productSlugs: ["godrej-hit-mosquito-fly-killer"],
    catalogLinks: [{ label: "Download Godrej Catalog", href: "/catalogs/godrej-catalog.pdf" }]
  },
  {
    slug: "gebi",
    name: "Gebi",
    logoPath: "/brands/gebi.png",
    summary: "Cleaning tools and brushware portfolio covering mops, toilet brushes, floor wipers, brooms, and utility cleaning accessories.",
    categorySlugs: ["brushware-tools", "cloth-wiping"],
    productSlugs: [
      "gebi-antibacterial-double-hockey-toilet-brush",
      "gebi-super-spin-mop-steel-spinner",
      "gebi-richline-floor-wiper",
      "gebi-toilet-brush-combo-pack"
    ],
    catalogLinks: [
      { label: "Download Gebi Trifold Catalog", href: "/catalogs/gebi-trifold-catalog.pdf" },
      { label: "Download Gebi E-Brochure", href: "/catalogs/gebi-e-brochure.pdf" }
    ]
  },
  {
    slug: "go-green",
    name: "Go Green",
    logoPath: "/brands/go-green.png",
    summary: "Garbage bag and waste-liner brand suited to hotels, hospitals, kitchens, homes, and office waste collection.",
    categorySlugs: ["waste-management-liners"],
    productSlugs: [
      "go-green-garbage-bag-standard",
      "go-green-oxo-biodegradable-garbage-bag"
    ],
    catalogLinks: [
      { label: "Download Garbage Bag Catalog", href: "/catalogs/go-green-garbage-bags.pdf" }
    ]
  },
  {
    slug: "park-avenue",
    name: "Park Avenue",
    logoPath: "/brands/park-avenue.png",
    summary: "Premium grooming, deodorant, shaving, and gifting line useful for hospitality amenities, executive kits, and gifting supply.",
    categorySlugs: ["hospitality-amenities"],
    productSlugs: [
      "park-avenue-essential-grooming-kit",
      "park-avenue-good-morning-grooming-kit"
    ],
    catalogLinks: [
      { label: "Download Park Avenue Detailer", href: "/catalogs/park-avenue-ks-detailer.pdf" }
    ]
  },
  {
    slug: "ks",
    name: "KS",
    logoPath: "/brands/ks.png",
    summary: "Compact fragrance line useful for gifting, travel-friendly personal care packs, and amenity-linked merchandising.",
    categorySlugs: ["hospitality-amenities"],
    productSlugs: ["ks-pocket-mobile-perfume"],
    catalogLinks: [
      { label: "Download Park Avenue + KS Detailer", href: "/catalogs/park-avenue-ks-detailer.pdf" }
    ]
  }
];

for (const brand of brandProfiles) {
  brand.catalogLinks = resolveCatalogLinks(brand.catalogLinks);
}

const products = [
  {
    slug: "taski-ergodisc-floor-polisher",
    name: "TASKI Ergodisc Floor Polisher",
    brand: "TASKI",
    brandSlug: "taski",
    categorySlug: "machinery-equipment",
    shortDescription: "Single-disc floor machine for polishing, scrubbing, and maintenance cleaning.",
    overview: "Designed for floor-care teams in hotels, hospitals, airports, and institutional sites requiring reliable daily operation and pad compatibility.",
    industry: ["Hospitality", "Healthcare", "Retail"],
    useCase: ["Floor polishing", "Scrubbing", "Maintenance cleaning"],
    tags: ["floor care", "machine", "single disc", "facility cleaning"],
    sku: "BHT-MCH-TSK-001",
    moq: 1,
    unit: "unit",
    stockStatus: "Made to Order",
    warehouse: "Ahmedabad Main Warehouse",
    gstRate: 18,
    priceRange: "Rs. 42,000 - Rs. 69,000",
    dealerPrice: "Contract based",
    specifications: [
      { label: "Motor", value: "1 HP industrial duty" },
      { label: "Disc Size", value: "17 inch" },
      { label: "Power", value: "230V" },
      { label: "Accessories", value: "Pad holder, tank, brush support" }
    ],
    documents: ["Technical data sheet", "Operator guide", "AMC scope"],
    features: ["Low vibration", "Pad compatibility", "On-site training available"],
    related: ["schevaran-wet-dry-vacuum", "3m-floor-pad-red-17"]
  },
  {
    slug: "schevaran-wet-dry-vacuum",
    name: "Schevaran Wet & Dry Vacuum Cleaner",
    brand: "Schevaran",
    brandSlug: "schevaran",
    categorySlug: "machinery-equipment",
    shortDescription: "Commercial vacuum system for dry dust pickup and liquid recovery in high-traffic facilities.",
    overview: "Suitable for facility management contractors, workshops, hospitals, and housekeeping teams that need dependable suction and service support.",
    industry: ["Facility Management", "Healthcare", "Manufacturing"],
    useCase: ["Wet recovery", "Dust pickup", "Workshop cleaning"],
    tags: ["vacuum", "wet and dry", "housekeeping", "utility cleaning"],
    sku: "BHT-MCH-SCH-002",
    moq: 1,
    unit: "unit",
    stockStatus: "In Stock",
    warehouse: "Sarkhej Service Hub",
    gstRate: 18,
    priceRange: "Rs. 18,500 - Rs. 29,500",
    dealerPrice: "Rs. 17,200 onwards",
    specifications: [
      { label: "Tank Capacity", value: "30-60 litres" },
      { label: "Motor", value: "Dual bypass motor options" },
      { label: "Application", value: "Wet and dry" },
      { label: "Serviceability", value: "Quick-access consumables" }
    ],
    documents: ["Brochure", "Spare list", "Warranty sheet"],
    features: ["Bulk order eligible", "AMC options", "Rapid dispatch"],
    related: ["taski-ergodisc-floor-polisher"]
  },
  {
    slug: "diversey-suma-san-d6-10",
    name: "Diversey Suma San D6.10 Food Contact Sanitizer",
    brand: "Diversey",
    brandSlug: "diversey",
    categorySlug: "food-grade-chemicals",
    shortDescription: "Food-contact surface sanitizing chemical for kitchen and food processing hygiene programs.",
    overview: "Built for hospitality kitchens, beverage counters, and food production environments requiring repeatable sanitation procedures and documentation support.",
    industry: ["Hospitality", "Food Service", "Food Processing"],
    useCase: ["Food-contact sanitation", "Kitchen hygiene", "Audit compliance"],
    tags: ["food grade", "sanitizer", "kitchen", "haccp"],
    sku: "BHT-FGC-DIV-006",
    moq: 2,
    unit: "can",
    stockStatus: "In Stock",
    warehouse: "Food Hygiene Zone",
    gstRate: 18,
    priceRange: "Rs. 1,950 - Rs. 2,450",
    dealerPrice: "Tier based",
    specifications: [
      { label: "Pack Size", value: "5 litres" },
      { label: "Application", value: "Food-contact sanitization" },
      { label: "Dilution", value: "As per SOP and use case" },
      { label: "Compliance", value: "Kitchen hygiene program support" }
    ],
    documents: ["MSDS", "Technical sheet", "Usage SOP"],
    features: ["Kitchen-ready", "Training supported", "Batch traceable"],
    related: ["dettol-hand-sanitizer-5l", "saraya-no-touch-soap-dispenser"]
  },
  {
    slug: "bhavy-laundry-detergent-plus",
    name: "Bhavy Laundry Detergent Plus",
    brand: "Bhavy Traders",
    brandSlug: "bhavy-traders",
    categorySlug: "chemical-products",
    shortDescription: "In-house institutional laundry detergent concentrate for hotels, hospitals, and uniform programs.",
    overview: "Developed for recurring institutional wash loads with dependable stain performance, procurement efficiency, and bulk ordering support.",
    industry: ["Hospitality", "Healthcare", "Institutional Laundry"],
    useCase: ["Linen washing", "Uniform care", "Bulk laundry processing"],
    tags: ["laundry", "detergent", "institutional", "linen care"],
    sku: "BHT-CHM-BHT-011",
    moq: 3,
    unit: "can",
    stockStatus: "In Stock",
    warehouse: "Ahmedabad Main Warehouse",
    gstRate: 18,
    priceRange: "Rs. 1,280 - Rs. 1,650",
    dealerPrice: "Rs. 1,190 onwards",
    specifications: [
      { label: "Pack Size", value: "20 litres" },
      { label: "Target Use", value: "Institutional laundry" },
      { label: "pH", value: "Alkaline wash chemistry" },
      { label: "Ordering", value: "Recurring schedule supported" }
    ],
    documents: ["MSDS", "Laundry process card"],
    features: ["Repeat order ready", "Bulk slab pricing", "Shift planning support"],
    related: ["real-premium-jumbo-roll", "dettol-hand-sanitizer-5l"]
  },
  {
    slug: "dettol-hand-sanitizer-5l",
    name: "Dettol Hand Sanitizer 5L",
    brand: "Dettol",
    brandSlug: "dettol",
    categorySlug: "chemical-products",
    shortDescription: "High-volume hand hygiene refill can for hospitals, offices, institutions, and retail counters.",
    overview: "A refill-focused hygiene supply item suited for dispenser programs and high-footfall hand hygiene stations.",
    industry: ["Healthcare", "Corporate", "Retail", "Education"],
    useCase: ["Hand hygiene", "Dispenser refilling", "Reception counters"],
    tags: ["sanitizer", "hand hygiene", "refill", "institutional"],
    sku: "BHT-CHM-DET-014",
    moq: 4,
    unit: "can",
    stockStatus: "In Stock",
    warehouse: "Washroom Systems Bay",
    gstRate: 18,
    priceRange: "Rs. 1,150 - Rs. 1,480",
    dealerPrice: "Rs. 1,060 onwards",
    specifications: [
      { label: "Pack Size", value: "5 litres" },
      { label: "Use", value: "Hand sanitizing" },
      { label: "Compatibility", value: "Manual and touch-free dispensers" },
      { label: "Billing", value: "GST invoice supported" }
    ],
    documents: ["Product sheet", "Safety note"],
    features: ["Recurring refill friendly", "Institutional stock planning", "Fast-moving SKU"],
    related: ["saraya-no-touch-soap-dispenser", "hygiene-fresh-hand-dryer-pro"]
  },
  {
    slug: "saraya-no-touch-soap-dispenser",
    name: "Saraya No-Touch Soap Dispenser",
    brand: "Saraya",
    brandSlug: "saraya",
    categorySlug: "dispensers-washroom",
    shortDescription: "Touch-free soap dispenser for hospitals, hotels, food counters, and compliance-driven washrooms.",
    overview: "Designed for hygiene-critical environments that require controlled dispensing, modern washroom presentation, and refill logistics.",
    industry: ["Healthcare", "Hospitality", "Food Service"],
    useCase: ["Hand wash stations", "OT wash areas", "Public washrooms"],
    tags: ["dispenser", "touch free", "washroom", "hygiene hardware"],
    sku: "BHT-DSP-SAR-020",
    moq: 5,
    unit: "unit",
    stockStatus: "Low Stock",
    warehouse: "Washroom Systems Bay",
    gstRate: 18,
    priceRange: "Rs. 3,600 - Rs. 4,250",
    dealerPrice: "Volume based",
    specifications: [
      { label: "Type", value: "No-touch automatic" },
      { label: "Mounting", value: "Wall mounted" },
      { label: "Refill Compatibility", value: "Bulk hygiene liquids" },
      { label: "Installation", value: "Available on request" }
    ],
    documents: ["Installation guide", "Product brochure"],
    features: ["Washroom upgrade ready", "Contactless hygiene", "Service support"],
    related: ["dettol-hand-sanitizer-5l", "hygiene-fresh-hand-dryer-pro"]
  },
  {
    slug: "hygiene-fresh-hand-dryer-pro",
    name: "Hygiene Fresh Hand Dryer Pro",
    brand: "Hygiene Fresh",
    brandSlug: "hygiene-fresh",
    categorySlug: "dispensers-washroom",
    shortDescription: "Commercial hand dryer for office, mall, institution, and hotel washroom retrofits.",
    overview: "Premium washroom hardware for reduced paper consumption and cleaner high-traffic hand-drying areas.",
    industry: ["Corporate", "Retail", "Hospitality"],
    useCase: ["Washroom modernization", "Touch-free drying", "Facility upgrades"],
    tags: ["hand dryer", "washroom", "electrical", "retrofit"],
    sku: "BHT-DSP-HGF-022",
    moq: 2,
    unit: "unit",
    stockStatus: "Made to Order",
    warehouse: "Project Dispatch Cell",
    gstRate: 18,
    priceRange: "Rs. 12,500 - Rs. 18,000",
    dealerPrice: "Project rate on request",
    specifications: [
      { label: "Body", value: "ABS / SS finish options" },
      { label: "Speed", value: "High-speed drying" },
      { label: "Voltage", value: "220-240V" },
      { label: "Use Case", value: "Commercial washrooms" }
    ],
    documents: ["Spec sheet", "Installation note"],
    features: ["Project pricing", "Installation support", "Energy-conscious choice"],
    related: ["saraya-no-touch-soap-dispenser", "real-premium-hand-towel-roll"]
  },
  {
    slug: "real-premium-jumbo-roll",
    name: "Real Premium Jumbo Tissue Roll",
    brand: "Real",
    brandSlug: "real",
    categorySlug: "paper-hygiene",
    shortDescription: "High-consumption jumbo tissue roll for institutional washrooms and public facilities.",
    overview: "A dependable recurring-consumption SKU for hotels, schools, offices, hospitals, and factory amenities.",
    industry: ["Corporate", "Healthcare", "Hospitality", "Education"],
    useCase: ["Washroom consumables", "Facility stocking", "Bulk monthly procurement"],
    tags: ["tissue", "jumbo roll", "washroom", "paper"],
    sku: "BHT-PPR-REA-031",
    moq: 10,
    unit: "box",
    stockStatus: "In Stock",
    warehouse: "Consumables Aisle",
    gstRate: 12,
    priceRange: "Rs. 950 - Rs. 1,350",
    dealerPrice: "Rs. 890 onwards",
    specifications: [
      { label: "Packaging", value: "Box quantity options available" },
      { label: "Use", value: "Washroom tissue program" },
      { label: "Compatibility", value: "Jumbo roll dispensers" },
      { label: "Supply Model", value: "Contract and recurring" }
    ],
    documents: ["Product sheet", "Dispensing compatibility guide"],
    features: ["Fast dispatch", "Monthly supply contracts", "Washroom pairing options"],
    related: ["real-premium-hand-towel-roll", "hygiene-fresh-hand-dryer-pro"]
  },
  {
    slug: "real-premium-hand-towel-roll",
    name: "Real Premium Hand Towel Roll",
    brand: "Real",
    brandSlug: "real",
    categorySlug: "paper-hygiene",
    shortDescription: "Absorbent hand towel solution for kitchens, washrooms, clinics, and food service counters.",
    overview: "Built for hygiene-critical drying points where paper towel dispensers are preferred over cloth or hand dryers.",
    industry: ["Food Service", "Healthcare", "Hospitality"],
    useCase: ["Hand drying", "Counter hygiene", "Kitchen stations"],
    tags: ["paper towel", "kitchen", "hand drying", "dispensing"],
    sku: "BHT-PPR-REA-032",
    moq: 8,
    unit: "box",
    stockStatus: "In Stock",
    warehouse: "Consumables Aisle",
    gstRate: 12,
    priceRange: "Rs. 1,150 - Rs. 1,540",
    dealerPrice: "Tier based",
    specifications: [
      { label: "Format", value: "Hand towel roll" },
      { label: "Use", value: "Kitchen and washroom dispensing" },
      { label: "Matching Hardware", value: "Manual dispenser options" },
      { label: "Supply", value: "Bulk and schedule-based" }
    ],
    documents: ["Product sheet"],
    features: ["Hygiene program compatible", "Bulk stocking", "Dispenser matching"],
    related: ["real-premium-jumbo-roll", "saraya-no-touch-soap-dispenser"]
  },
  {
    slug: "3m-floor-pad-red-17",
    name: "3M Red Floor Maintenance Pad 17 inch",
    brand: "3M",
    brandSlug: "3m",
    categorySlug: "machinery-equipment",
    shortDescription: "Maintenance pad for routine polishing and light floor cleaning operations.",
    overview: "A staple consumable for housekeeping and facility teams running rotary floor maintenance machines.",
    industry: ["Hospitality", "Retail", "Corporate"],
    useCase: ["Floor maintenance", "Polishing", "Routine cleaning"],
    tags: ["floor pad", "consumable", "polishing", "machine accessory"],
    sku: "BHT-MCH-3MM-041",
    moq: 12,
    unit: "piece",
    stockStatus: "In Stock",
    warehouse: "Machine Consumables Bay",
    gstRate: 18,
    priceRange: "Rs. 280 - Rs. 390",
    dealerPrice: "Bulk slab based",
    specifications: [
      { label: "Diameter", value: "17 inch" },
      { label: "Color", value: "Red" },
      { label: "Use", value: "Routine spray cleaning and polishing" },
      { label: "Machine Fit", value: "Single disc floor machines" }
    ],
    documents: ["Consumable guide"],
    features: ["Fast moving SKU", "Bulk pack availability", "AMC alignment"],
    related: ["taski-ergodisc-floor-polisher"]
  },
  {
    slug: "unger-window-cleaning-kit",
    name: "Unger Professional Window Cleaning Kit",
    brand: "Unger",
    brandSlug: "unger",
    categorySlug: "brushware-tools",
    shortDescription: "Professional window cleaning kit with squeegee, washer, pole support, and glass-cleaning accessories.",
    overview: "Built for facade teams, hotels, retail showrooms, and facility management contractors responsible for glass and frontage presentation.",
    industry: ["Retail", "Hospitality", "Facility Management"],
    useCase: ["Glass cleaning", "Storefront maintenance", "Facade care"],
    tags: ["glass cleaning", "squeegee", "facade", "window tool"],
    sku: "BHT-BRW-UNG-052",
    moq: 2,
    unit: "kit",
    stockStatus: "In Stock",
    warehouse: "Janitorial Tools Rack",
    gstRate: 18,
    priceRange: "Rs. 4,950 - Rs. 6,850",
    dealerPrice: "Project rate available",
    specifications: [
      { label: "Contents", value: "Squeegee, washer, handle, optional pole" },
      { label: "Use", value: "Glass and window cleaning" },
      { label: "Application", value: "Commercial interiors and facades" },
      { label: "Procurement", value: "Bulk project support" }
    ],
    documents: ["Product brochure"],
    features: ["Project kits", "Glass-care specialization", "Facility contractor ready"],
    related: ["gala-janitorial-trolley-xl"]
  },
  {
    slug: "gala-janitorial-trolley-xl",
    name: "Gala Janitorial Trolley XL",
    brand: "Gala",
    brandSlug: "gala",
    categorySlug: "brushware-tools",
    shortDescription: "Heavy-duty housekeeping trolley for multi-floor commercial maintenance operations.",
    overview: "Used by hotels, hospitals, educational campuses, and malls for structured housekeeping movement and efficient shift planning.",
    industry: ["Hospitality", "Healthcare", "Education", "Retail"],
    useCase: ["Housekeeping rounds", "Linen movement", "Consumable carry"],
    tags: ["janitorial trolley", "housekeeping", "multi floor", "utility cart"],
    sku: "BHT-BRW-GAL-061",
    moq: 1,
    unit: "unit",
    stockStatus: "Made to Order",
    warehouse: "Project Dispatch Cell",
    gstRate: 18,
    priceRange: "Rs. 14,500 - Rs. 21,000",
    dealerPrice: "Large-volume RFQ based",
    specifications: [
      { label: "Frame", value: "Heavy-duty housekeeping configuration" },
      { label: "Use", value: "Janitorial shift operations" },
      { label: "Accessories", value: "Bag and tray options" },
      { label: "Delivery", value: "Direct institutional dispatch" }
    ],
    documents: ["Configuration options sheet"],
    features: ["Bulk institutional supply", "Custom configuration", "Shift-efficiency focused"],
    related: ["unger-window-cleaning-kit"]
  },
  {
    slug: "aristo-pedal-bin-120l",
    name: "Aristo 120L Pedal Bin",
    brand: "Aristo",
    brandSlug: "aristo",
    categorySlug: "dispensers-washroom",
    shortDescription: "Large-volume pedal bin for washrooms, housekeeping stations, hospitals, and public areas.",
    overview: "Institutional waste collection solution for hygiene workflows requiring touch-free disposal and area-wise bin zoning.",
    industry: ["Healthcare", "Hospitality", "Corporate"],
    useCase: ["Waste segregation", "Public washrooms", "Housekeeping stations"],
    tags: ["pedal bin", "waste collection", "touch free", "washroom"],
    sku: "BHT-DSP-ARS-071",
    moq: 3,
    unit: "unit",
    stockStatus: "In Stock",
    warehouse: "Washroom Systems Bay",
    gstRate: 18,
    priceRange: "Rs. 2,450 - Rs. 3,250",
    dealerPrice: "Rs. 2,280 onwards",
    specifications: [
      { label: "Capacity", value: "120 litres" },
      { label: "Operation", value: "Pedal-operated" },
      { label: "Material", value: "Industrial-grade plastic" },
      { label: "Use", value: "Institutional waste collection" }
    ],
    documents: ["Product sheet"],
    features: ["Touch-free disposal", "Color options", "Area zoning ready"],
    related: ["go-green-garbage-bag-standard", "go-green-oxo-biodegradable-garbage-bag"]
  },
  {
    slug: "nitrile-safety-gloves-blue",
    name: "Blue Nitrile Safety Gloves",
    brand: "Bhavy Traders",
    brandSlug: "bhavy-traders",
    categorySlug: "ppe-safety",
    shortDescription: "Disposable nitrile gloves for chemical handling, washroom maintenance, housekeeping, and healthcare support tasks.",
    overview: "A practical PPE line item for hygiene teams, chemical decanting operations, facility maintenance, and routine safety issue systems.",
    industry: ["Healthcare", "Manufacturing", "Hospitality"],
    useCase: ["Chemical handling", "General PPE", "Cleaning operations"],
    tags: ["nitrile", "ppe", "gloves", "chemical handling"],
    sku: "BHT-PPE-BHT-081",
    moq: 20,
    unit: "box",
    stockStatus: "In Stock",
    warehouse: "Safety Consumables Bay",
    gstRate: 18,
    priceRange: "Rs. 360 - Rs. 520",
    dealerPrice: "Distributor slab available",
    specifications: [
      { label: "Material", value: "Nitrile" },
      { label: "Packaging", value: "Box-packed" },
      { label: "Use", value: "Cleaning and chemical handling" },
      { label: "Supply", value: "Bulk and recurring" }
    ],
    documents: ["Safety note"],
    features: ["Fast replenishment", "Recurring stock planning", "PPE line item"],
    related: ["dettol-hand-sanitizer-5l"]
  },
  {
    slug: "godrej-aer-spray-room-freshener",
    name: "Godrej aer Spray Room Freshener",
    brand: "Godrej aer",
    brandSlug: "godrej-aer",
    categorySlug: "air-care-pest-control",
    shortDescription: "Instant room freshener spray for washrooms, lobbies, guest rooms, and utility spaces.",
    overview: "Air-care spray line suited to hospitality, corporate washrooms, reception areas, and housekeeping replenishment programs.",
    industry: ["Hospitality", "Corporate", "Retail"],
    useCase: ["Room freshening", "Washroom freshness", "Guest-facing scenting"],
    tags: ["air freshener", "spray", "room fragrance", "washroom"],
    sku: "BHT-AIR-GAE-101",
    moq: 12,
    unit: "case",
    stockStatus: "In Stock",
    warehouse: "Air Care Rack",
    gstRate: 18,
    priceRange: "Rs. 160 - Rs. 225",
    dealerPrice: "Volume based",
    specifications: [
      { label: "Format", value: "Aerosol spray can" },
      { label: "Use", value: "Instant fragrance release" },
      { label: "Placement", value: "Washrooms, rooms, front office zones" },
      { label: "Reference", value: "Godrej brochure range" }
    ],
    documents: ["Godrej brochure", "Product image sheet"],
    features: ["Fast fragrance effect", "Retail and institutional fit", "Easy housekeeping use"],
    related: ["godrej-aer-power-pocket", "godrej-aer-matic-machine"]
  },
  {
    slug: "godrej-aer-power-pocket",
    name: "Godrej aer Power Pocket",
    brand: "Godrej aer",
    brandSlug: "godrej-aer",
    categorySlug: "air-care-pest-control",
    shortDescription: "Passive fragrance format for cabinets, washrooms, cars, and small enclosed spaces.",
    overview: "A low-maintenance fragrance line that suits housekeeping kits, washroom placement, cupboards, and front-desk merchandising.",
    industry: ["Hospitality", "Corporate", "Retail"],
    useCase: ["Passive air care", "Small space fragrance", "Washroom freshness"],
    tags: ["air care", "power pocket", "small spaces", "fragrance block"],
    sku: "BHT-AIR-GAE-102",
    moq: 24,
    unit: "box",
    stockStatus: "In Stock",
    warehouse: "Air Care Rack",
    gstRate: 18,
    priceRange: "Rs. 55 - Rs. 75",
    dealerPrice: "Retail and channel slab",
    specifications: [
      { label: "Format", value: "Passive pocket fragrance" },
      { label: "Placement", value: "Cabinets, washrooms, cars, counters" },
      { label: "Variants", value: "Multiple fragrances in brochure range" },
      { label: "Supply", value: "High-volume shelf SKU" }
    ],
    documents: ["Godrej brochure", "Range overview"],
    features: ["No power needed", "Compact format", "Good add-on line for facility buyers"],
    related: ["godrej-aer-spray-room-freshener", "godrej-aer-matic-machine"]
  },
  {
    slug: "godrej-aer-matic-machine",
    name: "Godrej aer Matic Machine",
    brand: "Godrej aer",
    brandSlug: "godrej-aer",
    categorySlug: "air-care-pest-control",
    shortDescription: "Automatic fragrance dispenser machine for reception, washroom, corridor, and public-space air care.",
    overview: "Automatic room fragrance hardware for sites that need timed fragrance release and better ambience control in guest-facing zones.",
    industry: ["Hospitality", "Corporate", "Retail"],
    useCase: ["Automatic fragrance release", "Washroom automation", "Lobby scenting"],
    tags: ["auto dispenser", "matic", "air care", "fragrance machine"],
    sku: "BHT-AIR-GAE-103",
    moq: 6,
    unit: "unit",
    stockStatus: "Made to Order",
    warehouse: "Project Dispatch Cell",
    gstRate: 18,
    priceRange: "Rs. 825 - Rs. 899",
    dealerPrice: "Project and dealer pricing available",
    specifications: [
      { label: "Type", value: "Automatic fragrance machine" },
      { label: "Compatibility", value: "Matic refill format" },
      { label: "Use", value: "Timed fragrance release" },
      { label: "Power", value: "Battery-operated program" }
    ],
    documents: ["Godrej catalog", "Machine range sheet"],
    features: ["Automatic ambiance control", "Suitable for facility programs", "Refill ecosystem available"],
    related: ["godrej-aer-spray-room-freshener", "godrej-aer-power-pocket"]
  },
  {
    slug: "godrej-hit-mosquito-fly-killer",
    name: "Godrej HIT Mosquito & Fly Killer",
    brand: "HIT",
    brandSlug: "hit",
    categorySlug: "air-care-pest-control",
    shortDescription: "Fast-action insect control aerosol for utility areas, stores, staff facilities, and public surroundings.",
    overview: "Practical pest-control stock line for facility teams managing mosquito or flying insect complaints in service and staff areas.",
    industry: ["Hospitality", "Corporate", "Retail", "Facility Management"],
    useCase: ["Insect control", "Mosquito control", "Utility area response"],
    tags: ["pest control", "mosquito", "fly killer", "aerosol"],
    sku: "BHT-AIR-HIT-104",
    moq: 12,
    unit: "case",
    stockStatus: "In Stock",
    warehouse: "Air Care Rack",
    gstRate: 18,
    priceRange: "Rs. 125 - Rs. 325",
    dealerPrice: "Volume based",
    specifications: [
      { label: "Formats", value: "Multiple can sizes in Godrej range" },
      { label: "Target Use", value: "Flying insects and mosquitoes" },
      { label: "Placement", value: "Utility, staff, and public service zones" },
      { label: "Reference", value: "Godrej brochure and catalog" }
    ],
    documents: ["Godrej brochure", "Range overview"],
    features: ["Fast-response utility item", "Recognized consumer brand", "Facility support line"],
    related: ["godrej-aer-spray-room-freshener"]
  },
  {
    slug: "go-green-garbage-bag-standard",
    name: "Go Green Standard Garbage Bag",
    brand: "Go Green",
    brandSlug: "go-green",
    categorySlug: "waste-management-liners",
    shortDescription: "High-quality PE garbage bag with sturdy handles, tear resistance, and leak resistance.",
    overview: "Supplied for general waste disposal in hotels, offices, hospitals, kitchens, and housekeeping operations where dependable daily waste handling is essential.",
    industry: ["Hospitality", "Corporate", "Healthcare", "Facility Management"],
    useCase: ["Dustbin lining", "General waste collection", "Housekeeping issue stock"],
    tags: ["garbage bag", "waste liner", "tear proof", "leak resistant"],
    sku: "BHT-WST-GOG-111",
    moq: 25,
    unit: "roll",
    stockStatus: "In Stock",
    warehouse: "Waste Consumables Rack",
    gstRate: 18,
    priceRange: "RFQ based by size and color",
    dealerPrice: "Project and bulk slab available",
    specifications: [
      { label: "Material", value: "High-quality PE plastic" },
      { label: "Core Benefits", value: "Tear-proof and leak-resistant" },
      { label: "Sizes", value: "17x19 to 36x48 options" },
      { label: "Colors", value: "Yellow, Red, Green, Orange, Black, Blue" }
    ],
    documents: ["Go Green garbage bag catalog"],
    features: ["Economical", "Dustbin fitment sizes", "Suitable for daily housekeeping use"],
    related: ["go-green-oxo-biodegradable-garbage-bag", "aristo-pedal-bin-120l"]
  },
  {
    slug: "go-green-oxo-biodegradable-garbage-bag",
    name: "Go Green Oxo-Biodegradable Garbage Bag",
    brand: "Go Green",
    brandSlug: "go-green",
    categorySlug: "waste-management-liners",
    shortDescription: "Oxo-biodegradable garbage bag line designed to reduce plastic waste while supporting daily bin-lining needs.",
    overview: "A facility-facing waste-bag line for customers who prefer more environment-conscious garbage bag options for general disposal workflows.",
    industry: ["Hospitality", "Corporate", "Healthcare", "Housekeeping Contractors"],
    useCase: ["General waste disposal", "Sustainable facility programs", "Bin lining"],
    tags: ["oxo biodegradable", "waste bag", "eco focused", "housekeeping"],
    sku: "BHT-WST-GOG-112",
    moq: 25,
    unit: "roll",
    stockStatus: "Made to Order",
    warehouse: "Waste Consumables Rack",
    gstRate: 18,
    priceRange: "RFQ based by size and grade",
    dealerPrice: "Bulk and tender pricing available",
    specifications: [
      { label: "Material", value: "PE with prodegradent additive" },
      { label: "Benefits", value: "Tear-proof, flexible, environment-oriented" },
      { label: "Use", value: "General waste disposal" },
      { label: "Catalog Source", value: "Sanghvi / Welpack Go Green PDF" }
    ],
    documents: ["Go Green garbage bag catalog"],
    features: ["Environment-focused option", "Flexible format", "Institutional waste program ready"],
    related: ["go-green-garbage-bag-standard", "aristo-pedal-bin-120l"]
  },
  {
    slug: "gebi-antibacterial-double-hockey-toilet-brush",
    name: "Gebi Antibacterial Double Hockey Toilet Brush",
    brand: "Gebi",
    brandSlug: "gebi",
    categorySlug: "brushware-tools",
    shortDescription: "Antibacterial toilet brush line for washrooms, housekeeping carts, and facility hygiene programs.",
    overview: "A janitorial brushware line pulled from the Gebi catalog for washroom maintenance, housekeeping issue stock, and recurring replacement cycles.",
    industry: ["Hospitality", "Healthcare", "Corporate"],
    useCase: ["Toilet cleaning", "Washroom maintenance", "Housekeeping stock"],
    tags: ["toilet brush", "antibacterial", "washroom", "brushware"],
    sku: "BHT-BRW-GEB-121",
    moq: 12,
    unit: "inner pack",
    stockStatus: "In Stock",
    warehouse: "Janitorial Tools Rack",
    gstRate: 18,
    priceRange: "RFQ based by pack size",
    dealerPrice: "Bulk carton pricing available",
    specifications: [
      { label: "Series", value: "Antibacterial Series" },
      { label: "Catalog Pack", value: "Inner 12 : Outer 144" },
      { label: "Application", value: "Toilet and washroom cleaning" },
      { label: "Source", value: "Gebi tri-fold catalogue" }
    ],
    documents: ["Gebi trifold catalog", "Gebi e-brochure"],
    features: ["Retail and institutional fit", "Washroom-focused", "Bulk carton movement"],
    related: ["gebi-toilet-brush-combo-pack", "gebi-richline-floor-wiper"]
  },
  {
    slug: "gebi-super-spin-mop-steel-spinner",
    name: "Gebi Super Spin Mop Steel Spinner",
    brand: "Gebi",
    brandSlug: "gebi",
    categorySlug: "brushware-tools",
    shortDescription: "Spin mop bucket system with steel spinner for household, hospitality, and light commercial floor mopping.",
    overview: "Useful for housekeeping teams, pantries, office cleanup points, and service apartments needing compact bucket mop systems.",
    industry: ["Hospitality", "Corporate", "Residential Services"],
    useCase: ["Floor mopping", "Room cleaning", "Compact housekeeping"],
    tags: ["spin mop", "bucket system", "steel spinner", "floor care"],
    sku: "BHT-BRW-GEB-122",
    moq: 6,
    unit: "unit",
    stockStatus: "In Stock",
    warehouse: "Janitorial Tools Rack",
    gstRate: 18,
    priceRange: "RFQ based by variant",
    dealerPrice: "Project and retail slab available",
    specifications: [
      { label: "Type", value: "Bucket mop with steel spinner" },
      { label: "Source", value: "Gebi tri-fold catalogue" },
      { label: "Use", value: "Floor mopping and wringing" },
      { label: "Buyer Fit", value: "Hospitality and office housekeeping" }
    ],
    documents: ["Gebi trifold catalog"],
    features: ["Compact format", "Popular housekeeping utility", "Retail and B2B compatible"],
    related: ["gebi-richline-floor-wiper"]
  },
  {
    slug: "gebi-richline-floor-wiper",
    name: "Gebi Richline Floor Wiper",
    brand: "Gebi",
    brandSlug: "gebi",
    categorySlug: "brushware-tools",
    shortDescription: "Floor wiper for wet floor management, washroom wiping, and daily utility cleaning.",
    overview: "A recurring housekeeping line item for daily floor water removal in washrooms, kitchens, corridors, and utility areas.",
    industry: ["Hospitality", "Healthcare", "Facility Management"],
    useCase: ["Water removal", "Wet floor maintenance", "Utility cleaning"],
    tags: ["floor wiper", "water removal", "housekeeping", "utility"],
    sku: "BHT-BRW-GEB-123",
    moq: 24,
    unit: "piece",
    stockStatus: "In Stock",
    warehouse: "Janitorial Tools Rack",
    gstRate: 18,
    priceRange: "RFQ based by size and carton quantity",
    dealerPrice: "Bulk carton pricing available",
    specifications: [
      { label: "Series", value: "Richline" },
      { label: "Pack", value: "Inner 24 : Outer 96" },
      { label: "Application", value: "Wet floor wiping" },
      { label: "Source", value: "Gebi tri-fold catalogue" }
    ],
    documents: ["Gebi trifold catalog"],
    features: ["Daily-use janitorial item", "Bulk movement friendly", "Suitable for wet zones"],
    related: ["gebi-antibacterial-double-hockey-toilet-brush"]
  },
  {
    slug: "gebi-toilet-brush-combo-pack",
    name: "Gebi Toilet Brush Combo Pack",
    brand: "Gebi",
    brandSlug: "gebi",
    categorySlug: "brushware-tools",
    shortDescription: "Mixed toilet brush range including round brush, brush with container, and hockey-style brush variants.",
    overview: "A grouped procurement line for customers sourcing multiple Gebi washroom brush styles from one vendor.",
    industry: ["Hospitality", "Healthcare", "Corporate"],
    useCase: ["Washroom toolkit buying", "Bulk housekeeping procurement", "Store replenishment"],
    tags: ["toilet brush", "combo", "washroom", "container brush"],
    sku: "BHT-BRW-GEB-124",
    moq: 24,
    unit: "mixed carton",
    stockStatus: "Made to Order",
    warehouse: "Janitorial Tools Rack",
    gstRate: 18,
    priceRange: "Mixed-carton RFQ basis",
    dealerPrice: "Dealer slab by assortment",
    specifications: [
      { label: "Variants", value: "Round, Hockey, Container, Double Hockey" },
      { label: "Source", value: "Gebi trifold and e-brochure" },
      { label: "Target Use", value: "Washroom cleaning assortment" },
      { label: "Supply Mode", value: "Mixed-carton institutional supply" }
    ],
    documents: ["Gebi trifold catalog", "Gebi e-brochure"],
    features: ["Assorted buying convenience", "Useful for large housekeeping teams", "Supports retail and B2B demand"],
    related: ["gebi-antibacterial-double-hockey-toilet-brush", "gebi-richline-floor-wiper"]
  },
  {
    slug: "park-avenue-essential-grooming-kit",
    name: "Park Avenue Essential Grooming Kit",
    brand: "Park Avenue",
    brandSlug: "park-avenue",
    categorySlug: "hospitality-amenities",
    shortDescription: "Gift and hospitality grooming kit with shaving razor, brush, cream, soap, deo shot, and travel pouch.",
    overview: "Suitable for festive gifting, executive hamper lines, and hospitality-linked premium amenity or welcome kit requirements.",
    industry: ["Hospitality", "Corporate Gifting", "Promotional Supply"],
    useCase: ["Gift kit", "Welcome kit", "Executive gifting"],
    tags: ["grooming kit", "gifting", "travel pouch", "amenities"],
    sku: "BHT-HAM-PAV-131",
    moq: 10,
    unit: "kit",
    stockStatus: "Made to Order",
    warehouse: "Project Dispatch Cell",
    gstRate: 18,
    priceRange: "MRP reference Rs. 460",
    dealerPrice: "Commercial inquiry based",
    specifications: [
      { label: "Contents", value: "Razor, shaving brush, cream, soap, deo shot, pouch" },
      { label: "Catalog Source", value: "Park Avenue + KS detailer" },
      { label: "Use", value: "Gift and amenity program" },
      { label: "Format", value: "Packed grooming kit" }
    ],
    documents: ["Park Avenue + KS detailer"],
    features: ["Corporate gifting potential", "Hospitality amenity fit", "Ready-made pack concept"],
    related: ["park-avenue-good-morning-grooming-kit", "ks-pocket-mobile-perfume"]
  },
  {
    slug: "park-avenue-good-morning-grooming-kit",
    name: "Park Avenue Good Morning Grooming Kit",
    brand: "Park Avenue",
    brandSlug: "park-avenue",
    categorySlug: "hospitality-amenities",
    shortDescription: "Premium grooming set with Good Morning fragrance line and travel-friendly personal care pieces.",
    overview: "A better-fit option for guest gifting, employee reward kits, and hospitality premium welcome kits needing known branded grooming items.",
    industry: ["Hospitality", "Corporate Gifting", "Promotional Supply"],
    useCase: ["Gift kit", "Travel kit", "Branded amenity pack"],
    tags: ["good morning", "grooming kit", "hotel gifting", "personal care"],
    sku: "BHT-HAM-PAV-132",
    moq: 10,
    unit: "kit",
    stockStatus: "Made to Order",
    warehouse: "Project Dispatch Cell",
    gstRate: 18,
    priceRange: "MRP reference Rs. 625",
    dealerPrice: "Commercial inquiry based",
    specifications: [
      { label: "Contents", value: "Razor, shaving brush, cream, soap, body spray, pouch" },
      { label: "Range", value: "Good Morning fragrance line" },
      { label: "Source", value: "Park Avenue + KS detailer" },
      { label: "Use", value: "Gift and hospitality kit" }
    ],
    documents: ["Park Avenue + KS detailer"],
    features: ["Branded presentation", "Useful for festive procurement", "Amenity and gifting crossover"],
    related: ["park-avenue-essential-grooming-kit", "ks-pocket-mobile-perfume"]
  },
  {
    slug: "ks-pocket-mobile-perfume",
    name: "KS Pocket Mobile Perfume",
    brand: "KS",
    brandSlug: "ks",
    categorySlug: "hospitality-amenities",
    shortDescription: "Portable pocket perfume format for travel kits, gifting packs, and compact personal care bundles.",
    overview: "A small-format fragrance line that can be bundled into gifting packs, amenity kits, and promotional purchases.",
    industry: ["Hospitality", "Corporate Gifting", "Retail Add-on"],
    useCase: ["Pocket perfume", "Kit add-on", "Travel pack"],
    tags: ["pocket perfume", "travel size", "gifting", "fragrance"],
    sku: "BHT-HAM-KS-133",
    moq: 20,
    unit: "hanger pack",
    stockStatus: "In Stock",
    warehouse: "Gifting and Amenities Rack",
    gstRate: 18,
    priceRange: "MRP reference Rs. 70 - Rs. 75",
    dealerPrice: "Bulk slab available",
    specifications: [
      { label: "Net Content", value: "18 ml" },
      { label: "Format", value: "Pocket / hanger format" },
      { label: "Source", value: "Park Avenue + KS detailer" },
      { label: "Use", value: "Travel-friendly fragrance" }
    ],
    documents: ["Park Avenue + KS detailer"],
    features: ["Compact and giftable", "Easy to bundle", "Retail and institutional utility"],
    related: ["park-avenue-essential-grooming-kit", "park-avenue-good-morning-grooming-kit"]
  }
];

for (const pdfBrand of [...pdfBrandProfiles, ...uploadedBrandProfiles]) {
  const existingBrand = brandProfiles.find((brand) => brand.slug === pdfBrand.slug);

  if (existingBrand) {
    const existingCatalogLinks = existingBrand.catalogLinks ?? [];
    const incomingCatalogLinks = pdfBrand.catalogLinks ?? [];
    const mergedCatalogLinks = [...existingCatalogLinks];

    incomingCatalogLinks.forEach((link) => {
      if (!mergedCatalogLinks.some((item) => item.href === link.href)) {
        mergedCatalogLinks.push(link);
      }
    });

    existingBrand.catalogLinks = mergedCatalogLinks;
    existingBrand.categorySlugs = Array.from(
      new Set([...(existingBrand.categorySlugs ?? []), ...(pdfBrand.categorySlugs ?? [])])
    );
    existingBrand.productSlugs = Array.from(
      new Set([...(existingBrand.productSlugs ?? []), ...(pdfBrand.productSlugs ?? [])])
    );

    for (const [key, value] of Object.entries(pdfBrand)) {
      if (["slug", "catalogLinks", "categorySlugs", "productSlugs"].includes(key)) {
        continue;
      }

      if (value && !existingBrand[key]) {
        existingBrand[key] = value;
      }
    }
  } else {
    brandProfiles.push({
      catalogLinks: [],
      categorySlugs: [],
      productSlugs: [],
      ...pdfBrand
    });
  }
}

const existingProductSlugs = new Set(products.map((product) => product.slug));
const mergedUploadedProducts = [...pdfProducts, ...uploadedProducts].filter((product) => {
  if (existingProductSlugs.has(product.slug)) {
    return false;
  }

  existingProductSlugs.add(product.slug);
  return true;
});

products.push(...mergedUploadedProducts);

const categoryVisuals = {
  "machinery-equipment": {
    imagePath: "/categories/shop-machinery-equipment.webp",
    heroImagePath: "/products/taski-ergodisc-floor-polisher.png",
    featureProductImagePath: "/products/taski-ergodisc-floor-polisher.png"
  },
  "chemical-products": {
    imagePath: "/categories/shop-chemical-products.webp",
    heroImagePath: "/products/dettol-hand-sanitizer-5l.png",
    featureProductImagePath: "/products/dettol-hand-sanitizer-5l.png"
  },
  "food-grade-chemicals": {
    imagePath: "/categories/shop-food-grade-chemicals.webp",
    heroImagePath: "/products/diversey-suma-san-d6-10.png",
    featureProductImagePath: "/products/diversey-suma-san-d6-10.png"
  },
  "paper-hygiene": {
    imagePath: "/categories/shop-paper-hygiene.webp",
    heroImagePath: "/products/real-premium-jumbo-roll.png",
    featureProductImagePath: "/products/real-premium-jumbo-roll.png"
  },
  "cloth-wiping": {
    imagePath: "/categories/shop-cloth-wiping.webp",
    heroImagePath: "/categories/shop-cloth-wiping.webp",
    featureProductImagePath: "/categories/shop-cloth-wiping.webp"
  },
  "brushware-tools": {
    imagePath: "/categories/shop-brushware-tools.webp",
    heroImagePath: "/products/gebi-super-spin-mop-steel-spinner.png",
    featureProductImagePath: "/products/gebi-super-spin-mop-steel-spinner.png"
  },
  "dispensers-washroom": {
    imagePath: "/categories/shop-dispensers-washroom.webp",
    heroImagePath: "/products/saraya-no-touch-soap-dispenser.png",
    featureProductImagePath: "/products/saraya-no-touch-soap-dispenser.png"
  },
  "ppe-safety": {
    imagePath: "/categories/shop-ppe-safety.webp",
    heroImagePath: "/products/nitrile-safety-gloves-blue.png",
    featureProductImagePath: "/products/nitrile-safety-gloves-blue.png"
  },
  "waste-management-liners": {
    imagePath: "/categories/shop-waste-management-liners.webp",
    heroImagePath: "/products/go-green-garbage-bag-standard.png",
    featureProductImagePath: "/products/go-green-garbage-bag-standard.png"
  },
  "air-care-pest-control": {
    imagePath: "/categories/shop-air-care-pest-control.webp",
    heroImagePath: "/products/godrej-aer-spray-room-freshener.png",
    featureProductImagePath: "/products/godrej-aer-spray-room-freshener.png"
  },
  "hospitality-amenities": {
    imagePath: "/categories/shop-hospitality-amenities.webp",
    heroImagePath: "/products/park-avenue-essential-grooming-kit.png",
    featureProductImagePath: "/products/park-avenue-essential-grooming-kit.png"
  }
};

const brandVisuals = {
  diversey: { spotlightImagePath: "/products/diversey-suma-san-d6-10.png" },
  taski: { spotlightImagePath: "/products/taski-ergodisc-floor-polisher.png" },
  schevaran: { spotlightImagePath: "/products/schevaran-wet-dry-vacuum.png" },
  "3m": { spotlightImagePath: "/products/3m-floor-pad-red-17.png" },
  unger: { spotlightImagePath: "/products/unger-window-cleaning-kit.png" },
  saraya: { spotlightImagePath: "/products/saraya-no-touch-soap-dispenser.png" },
  dettol: { spotlightImagePath: "/products/dettol-hand-sanitizer-5l.png" },
  real: { spotlightImagePath: "/products/real-premium-jumbo-roll.png" },
  gala: { spotlightImagePath: "/products/gala-janitorial-trolley-xl.png" },
  aristo: { spotlightImagePath: "/products/aristo-pedal-bin-120l.png" },
  "hygiene-fresh": { spotlightImagePath: "/products/hygiene-fresh-hand-dryer-pro.png" },
  godrej: { spotlightImagePath: "/products/godrej-hit-mosquito-fly-killer.png" },
  "godrej-aer": { spotlightImagePath: "/products/godrej-aer-spray-room-freshener.png" },
  hit: {
    logoPath: "/brands/hit.svg",
    spotlightImagePath: "/products/godrej-hit-mosquito-fly-killer.png"
  },
  gebi: { spotlightImagePath: "/products/gebi-super-spin-mop-steel-spinner.png" },
  "go-green": { spotlightImagePath: "/products/go-green-garbage-bag-standard.png" },
  "park-avenue": { spotlightImagePath: "/products/park-avenue-essential-grooming-kit.png" },
  ks: { spotlightImagePath: "/products/ks-pocket-mobile-perfume.png" }
};

const productVisuals = {
  "taski-ergodisc-floor-polisher": "/products/taski-ergodisc-floor-polisher.png",
  "schevaran-wet-dry-vacuum": "/products/schevaran-wet-dry-vacuum.png",
  "diversey-suma-san-d6-10": "/products/diversey-suma-san-d6-10.png",
  "bhavy-laundry-detergent-plus": "/products/bhavy-laundry-detergent-plus.png",
  "dettol-hand-sanitizer-5l": "/products/dettol-hand-sanitizer-5l.png",
  "saraya-no-touch-soap-dispenser": "/products/saraya-no-touch-soap-dispenser.png",
  "hygiene-fresh-hand-dryer-pro": "/products/hygiene-fresh-hand-dryer-pro.png",
  "real-premium-jumbo-roll": "/products/real-premium-jumbo-roll.png",
  "real-premium-hand-towel-roll": "/products/real-premium-hand-towel-roll.png",
  "3m-floor-pad-red-17": "/products/3m-floor-pad-red-17.png",
  "unger-window-cleaning-kit": "/products/unger-window-cleaning-kit.png",
  "gala-janitorial-trolley-xl": "/products/gala-janitorial-trolley-xl.png",
  "aristo-pedal-bin-120l": "/products/aristo-pedal-bin-120l.png",
  "nitrile-safety-gloves-blue": "/products/nitrile-safety-gloves-blue.png",
  "godrej-aer-spray-room-freshener": "/products/godrej-aer-spray-room-freshener.png",
  "godrej-aer-power-pocket": "/products/godrej-aer-power-pocket.png",
  "godrej-aer-matic-machine": "/products/godrej-aer-matic-machine.png",
  "godrej-hit-mosquito-fly-killer": "/products/godrej-hit-mosquito-fly-killer.png",
  "go-green-garbage-bag-standard": "/products/go-green-garbage-bag-standard.png",
  "go-green-oxo-biodegradable-garbage-bag": "/products/go-green-oxo-biodegradable-garbage-bag.png",
  "gebi-antibacterial-double-hockey-toilet-brush": "/products/gebi-antibacterial-double-hockey-toilet-brush.png",
  "gebi-super-spin-mop-steel-spinner": "/products/gebi-super-spin-mop-steel-spinner.png",
  "gebi-richline-floor-wiper": "/products/gebi-richline-floor-wiper.png",
  "gebi-toilet-brush-combo-pack": "/products/gebi-toilet-brush-combo-pack.png",
  "park-avenue-essential-grooming-kit": "/products/park-avenue-essential-grooming-kit.png",
  "park-avenue-good-morning-grooming-kit": "/products/park-avenue-good-morning-grooming-kit.png",
  "ks-pocket-mobile-perfume": "/products/ks-pocket-mobile-perfume.png"
};

for (const category of categories) {
  Object.assign(category, categoryVisuals[category.slug] ?? {});
  category.productCount = products.filter((product) => product.categorySlug === category.slug).length;
}

for (const brand of brandProfiles) {
  Object.assign(brand, brandVisuals[brand.slug] ?? {});
  const matchingProducts = products.filter((product) => product.brandSlug === brand.slug);

  if (matchingProducts.length > 0) {
    brand.productSlugs = Array.from(
      new Set([...(brand.productSlugs ?? []), ...matchingProducts.map((product) => product.slug)])
    );
    brand.categorySlugs = Array.from(
      new Set([...(brand.categorySlugs ?? []), ...matchingProducts.map((product) => product.categorySlug)])
    );
  }
}

for (const product of products) {
  const category = categories.find((item) => item.slug === product.categorySlug);
  product.imagePath = productImageOverrides[product.slug] ?? productVisuals[product.slug] ?? product.imagePath ?? category?.featureProductImagePath ?? category?.imagePath ?? null;
  product.categoryImagePath = category?.imagePath ?? null;
  product.pricing = buildProductPricing(product);
}

const productImageWarnings = getProductImageWarnings(products);

export {
  brandProfiles,
  categories,
  productImageWarnings,
  products
};
