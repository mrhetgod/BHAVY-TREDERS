import { resolveCatalogLinks } from "./catalog-assets";
import { labelToSlug } from "./utils";
import productImageOverrides from "./product-image-overrides.json";
import { RFQ_NOTE, buildVariant, splitOptionLabels } from "./product-variants";

const brandDefaults = {
  gala: {
    brand: "Gala",
    brandSlug: "gala",
    imagePath: "/products/gala-janitorial-trolley-xl.png"
  },
  taski: {
    brand: "TASKI",
    brandSlug: "taski",
    imagePath: "/products/taski-ergodisc-floor-polisher.png"
  },
  dabur: {
    brand: "Dabur",
    brandSlug: "dabur",
    imagePath: "/products/pdf-catalogs/institutional-brochure-final-p02.jpg"
  },
  godrej: {
    brand: "Godrej",
    brandSlug: "godrej",
    imagePath: "/products/godrej-aer-spray-room-freshener.png"
  },
  walker: {
    brand: "Walker",
    brandSlug: "walker",
    logoPath: "/brands/walker.svg",
    imagePath: "/products/walker-phenyl-400ml.png"
  },
  roots: {
    brand: "Roots",
    brandSlug: "roots",
    logoPath: "/brands/roots.svg",
    imagePath: "/products/roots-flipper-plus.png"
  },
  asper: {
    brand: "Aspen Clean",
    brandSlug: "aspen-clean",
    logoPath: "/brands/aspen-clean.svg",
    imagePath: "/products/aspen-clean-starter-kit.png"
  },
  mrinmoyee: {
    brand: "Mrinmoyee",
    brandSlug: "mrinmoyee",
    logoPath: "/brands/mrinmoyee.svg",
    imagePath: "/products/mrinmoyee-round-dust-brush.png"
  },
  "scotch-brite": {
    brand: "Scotch-Brite",
    brandSlug: "scotch-brite",
    logoPath: "/brands/scotch-brite.svg",
    imagePath: "/products/scotch-brite-super-strong-scrub-pad.png"
  },
  "3m": {
    brand: "3M",
    brandSlug: "3m",
    imagePath: "/products/3m-floor-pad-red-17.png"
  },
  aristo: {
    brand: "Aristo",
    brandSlug: "aristo",
    imagePath: "/products/aristo-pedal-bin-120l.png"
  },
  reckitt: {
    brand: "Reckitt",
    brandSlug: "reckitt",
    logoPath: "/brands/reckitt.svg",
    imagePath: "/products/lizol-disinfectant-surface-cleaner.png"
  },
  dettol: {
    brand: "Dettol",
    brandSlug: "dettol",
    imagePath: "/products/dettol-hand-sanitizer-5l.png"
  },
  "bhavy-traders": {
    brand: "Bhavy Traders",
    brandSlug: "bhavy-traders",
    imagePath: "/products/bhavy-laundry-detergent-plus.png"
  },
  mist: {
    brand: "Mystair",
    brandSlug: "mystair",
    logoPath: "/brands/mistar.svg",
    imagePath: "/products/mystair-nxt-aerosol-dispenser.png",
    catalogLinks: [
      { label: "Mystair product catalog", href: "/catalogs/product-catalog-mystair-6.pdf" }
    ]
  }
};

const categoryByKeyword = [
  [/machine|sweeper|scrubber drier|vacuum|pressure|hydroblast|burnisher|scrub e|scrub b|orbis|roots/i, "machinery-equipment"],
  [/chemical|cleaner|toilet|floor cleaner|phenyl|detergent|dishwash|degreaser|polish|descaler|suma|clax|dazzl|lizol|harpic|teepol|bleaching/i, "chemical-products"],
  [/juice|tea|beverage/i, "hospitality-amenities"],
  [/soap|shampoo|toothpaste|shaving|cream|hand wash|cinthol|meswak|promise|vatika|odomos/i, "hospitality-amenities"],
  [/tissue|napkin|towel|roll|paper|dispenser/i, "paper-hygiene"],
  [/bin|bucket|dust bin|garbage|waste|laundry bin|drum/i, "waste-management-liners"],
  [/mop|broom|brush|wiper|scrub|scraper|squeegee|duster|dustpan|cloth|microfiber|gloves|pole|caddy|caution|hanger/i, "brushware-tools"],
  [/freshener|odor|odonil|aer|hit|good knight|spray|coil|mosquito/i, "air-care-pest-control"]
];

const zeroGstKeywords = /broom|kharata/i;
const fiveGstKeywords = /duster/i;

function getCategorySlug(name, suppliedCategory = "") {
  const text = `${name} ${suppliedCategory}`;
  return categoryByKeyword.find(([pattern]) => pattern.test(text))?.[1] ?? "brushware-tools";
}

function getGstRate(name, categorySlug) {
  if (zeroGstKeywords.test(name)) {
    return 0;
  }

  if (fiveGstKeywords.test(name)) {
    return 5;
  }

  if (categorySlug === "hospitality-amenities") {
    return 18;
  }

  return 18;
}

function parsePrice(price) {
  if (price === null || price === undefined || price === "") {
    return null;
  }

  if (typeof price === "number") {
    return price;
  }

  const match = String(price).match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function makeProduct(brandKey, item, index) {
  const brand = brandDefaults[brandKey];
  const name = item.name;
  const categorySlug = item.categorySlug ?? getCategorySlug(name, item.category);
  const price = parsePrice(item.price);
  const slug = labelToSlug(`${brand.brand} ${name}`);
  const overrideImagePath = productImageOverrides[slug];
  const skuPrefix = brand.brandSlug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);

  const product = {
    slug,
    name,
    brand: brand.brand,
    brandSlug: brand.brandSlug,
    categorySlug,
    shortDescription: item.description ?? `${name} for professional housekeeping, facility, hospitality, hospital, corporate, and industrial supply use.`,
    overview: item.description ?? `${name} is mapped from the supplied Bhavy Traders product upload list with brand, category, size, price, GST, and RFQ handling rules applied.`,
    industry: ["Hospitality", "Healthcare", "Corporate", "Facility Management", "Manufacturing"],
    useCase: [item.use ?? item.category ?? "Housekeeping supply", "Bulk procurement", "Facility operations"],
    tags: [brand.brand.toLowerCase(), categorySlug.replace(/-/g, " "), "uploaded catalog"],
    sku: `BHT-UP-${skuPrefix}-${String(index + 1).padStart(4, "0")}`,
    moq: 1,
    unit: item.unit ?? "piece",
    stockStatus: "In Stock",
    warehouse: "Ahmedabad Main Warehouse",
    gstRate: item.gstRate ?? getGstRate(name, categorySlug),
    priceRange: price ? `Rs. ${price}` : "RFQ based",
    dealerPrice: price ? "Bulk slab available" : "RFQ based",
    specifications: [
      { label: "Brand", value: brand.brand },
      { label: "Category", value: item.category ?? categorySlug.replace(/-/g, " ") },
      { label: "Size / Pack", value: item.size ?? item.pack ?? "Standard" },
      { label: "Variant / Fragrance", value: item.variant ?? "As per stock availability" },
      { label: "Upload Source", value: "User supplied catalogue list" }
    ],
    documents: ["Uploaded product list", "GST rule applied", "RFQ rule applied"],
    features: ["B2B catalogue ready", price ? "Fixed price entered" : "RFQ Based tag applied", "Brand and category mapped"],
    related: [],
    imagePath: item.imagePath ?? overrideImagePath ?? brand.imagePath
  };
  product.variants = buildUploadedVariants(product, item, price);
  return product;
}

function buildUploadedVariants(product, item, price) {
  if (Array.isArray(item.variants) && item.variants.length > 0) {
    return item.variants.map((variant, index) =>
      buildVariant({
        product,
        label: variant.label,
        price: variant.price,
        note: variant.note,
        idSuffix: index + 1,
        flavor: variant.flavor ?? item.variant,
        sku: variant.sku,
        status: variant.status,
        variantImage: variant.variantImage
      })
    );
  }

  const labels = splitOptionLabels(item.size ?? item.pack ?? "Standard");
  return labels.map((label, index) =>
    buildVariant({
      product,
      label,
      price: index === 0 ? price : null,
      note: price === null || index > 0 ? RFQ_NOTE : "Fixed price variant",
      idSuffix: index + 1,
      flavor: item.variant
    })
  );
}

const galaItems = [
  ["Gala No Dust Broom XL", 160], ["Gala Super Scrub", 3500], ["Gala Steel Scrub", 15],
  ["Sparkle Magic 3 X $-5pcs Combi Pack", 50], ["Turbo Spine Mop", 1550], ["Quick Spin Mop", 900],
  ["Spin Mop Smarty", 850], ["microfibre Twist Mop", 500], ["Mopking Cotton mop", 520],
  ["Easy clip n flip mop", 360], ["orbit Deck MOP", 250], ["T-Mop", 265],
  ["Microfibre Looped Mop", 400], ["PVA Mop", 700], ["Laxmi Grass Broom", 115],
  ["Dustpan", 45], ["king +kong Grass broom", 150], ["Dustgo", 140],
  ["Chandra Kharata", 65], ["Plastic Broom Plus", 70], ["Hardy", 240],
  ["Mr. Tall", 250], ["Power Mop", 825], ["Dust Control Mop 18", 350],
  ["Advanced Floor Cloth", 100], ["Ezee Squeezee", 100], ["Kitchen Moppy", 65],
  ["stylo sink", 60], ["Hexa big", 75], ["Plunger Medium", 65],
  ["Fridge jar", 25], ["gala microfiber dust", 140], ["Sponge wipes", 150],
  ["gala microfiber electrostatic dust cloth", 100], ["microfiber color 4 pcs set", 100],
  ["Leader Plus", 200], ["Double Lip Wiper", 200], ["Angle Wiper", 90],
  ["Tollean with container", 130], ["Toilex with Roundy Conatiner", 180],
  ["Toilex with Square container", 140], ["Super Hockey", 65], ["Double hockey", 65],
  ["toilex", 45], ["Brushtile Soft", 30], ["Clothey", 40], ["Patla Soft", 45],
  ["Chandra Gold", 40], ["Brushtile Hard", 120], ["iron Bull", 125], ["Iron Brush", 35],
  ["Long Handle floor Scrubber", 125]
].map(([name, price]) => ({ name, price, category: "Gala housekeeping tools" }));

const taskiItems = [
  ["Taski R1 Super", 1386, "Toilet Cleaner", "5L / 500ml", "Toilet bowl cleaner"],
  ["Taski R2", 1201, "Hard Surface Cleaner", "5L / 500ml", "Floor and surface cleaning"],
  ["Taski R3", 1719, "Glass Cleaner", "5L / 500ml spray", "Glass and mirror cleaner"],
  ["Taski R4 Shine Up", 2547, "Furniture Maintainer", "5L / 500ml", "Furniture polish"],
  ["Taski R5", 1206, "Air Freshener", "5L / 500ml", "Floral Fresh"],
  ["Taski R6", 850, "Toilet Descaler", "5L", "Washroom descaling"],
  ["Taski R7", 652.5, "Bathroom Cleaner", "5L", "Bathroom surface cleaner"],
  ["Taski R9", 1206, "Carpet Cleaner", "5L", "Carpet shampoo"],
  ["Taski R1 Super Plus", 1400, "Housekeeping Divermite", "1.5L cartridge", "Toilet cleaner concentrate"],
  ["Taski R2 Plus", 1210, "Housekeeping Divermite", "1.5L cartridge", "Surface cleaner concentrate"],
  ["Taski R3 Plus", 1680, "Housekeeping Divermite", "1.5L cartridge", "Glass cleaner concentrate"],
  ["Taski R5 Plus", 3305, "Housekeeping Divermite", "1.5L cartridge", "Air freshener concentrate"],
  ["Taski Sani Cid Conc", 1180, "Housekeeping Divermite", "1.5L", "Acidic bathroom cleaner"],
  ["Taski Chemical Dosing Dispenser", 2600, "Chemical Dispenser", "Wall mount", "Chemical dosing dispenser"],
  ["Good Sense Odor Eliminator", null, "Odor Control", "5L", "Fresh neutralizer"],
  ["Taski Fresh & Clean Urinal Screen", 410, "Odor Control", "Box pack 1 piece", "Citrus / Lavender / Jasmine"],
  ["Good Sense Automatic Dispenser Spray", 70200, "Odor Control", "Aerosol refill pack of 12", "Automatic fragrance refill"],
  ["Tuscan Garden Refill", 90100, "Odor Control", "Refill pack", "Tuscan Garden fragrance"],
  ["Taski Green Apple", 1480, "Odor Control", "5L", "Green Apple fragrance"],
  ["Emerel Plus", 505, "Specialty Chemicals", "5L", "Cream cleanser"],
  ["Taski Metal Polish", null, "Specialty Chemicals", "200ml bottle", "Metal surface polish"],
  ["Gum Remover", 165, "Carpet Care", "Aerosol can", "Gum stain remover"],
  ["P.O.G Spotter Gel", 2686, "Carpet Care", "Bottle pack", "Oil and grease stain remover"],
  ["General Purpose Spotter", 852, "Carpet Care", "Bottle pack", "General stain remover"],
  ["Taski Spiral", 600, "Floor Cleaner", "5L", "Daily floor maintenance"],
  ["Taski Spiral HD", 1250, "Heavy Duty Floor Cleaner", "5L", "Heavy soil floor cleaning"],
  ["Nobile Plus", 9500, "Floor Polish", "5L", "High gloss floor polish"],
  ["Jontec Terranova", 3500, "Floor Maintainer", "5L", "Floor restoration and shine"],
  ["Taski Lenio", 7500, "Floor Maintainer", "5L", "Floor gloss enhancement"],
  ["Taski R20 Strip", 1480, "Floor Stripper", "5L", "Removes old polish coating"],
  ["Taski Floor Pads", 400, "Machine Pads", "Various", "Scrubbing / buffing / polishing"],
  ["Suma Bac", 2400, "Kitchen Care", "5L", "Bactericidal cleaner"],
  ["Suma Grill Hi Temp", 1900, "Kitchen Care", "5L", "High temperature grill cleaner"],
  ["Suma Ultra", 3420, "Kitchen Care", "5L", "Heavy duty degreaser"],
  ["Suma Select", 3700, "Kitchen Care", "5L", "Multipurpose cleaner"],
  ["Suma Dime", 17320, "Kitchen Care", "5L", "Dishwash cleaner"],
  ["Suma Det", 810, "Kitchen Care", "5L", "General detergent cleaner"],
  ["Suma Star", 4200, "Kitchen Care", "5L", "Premium dishwash liquid"],
  ["Suma Extra", 635, "Kitchen Care", "5L", "Extra strength cleaner"],
  ["Suma Multi", 630, "Kitchen Care", "5L", "Multi-surface cleaner"],
  ["Suma Sol", 1350, "Kitchen Care", "5L", "Solvent cleaner"],
  ["Suma Tab", 270, "Kitchen Care", "Tablet pack", "Dishwasher tablets"],
  ["Suma Inox", 2050, "Kitchen Care", "Bottle pack", "Stainless steel polish"],
  ["Suma Break-up HD", 1035, "Kitchen Care", "5L", "Heavy duty degreaser"],
  ["Suma Carbon Remover", 2710, "Kitchen Care", "5L", "Carbon deposit remover"],
  ["Suma Scale", 1450, "Kitchen Care", "5L", "Scale remover"],
  ["Suma Drain", 1050, "Kitchen Care", "5L", "Drain cleaner"],
  ["Suma Grill", 1970, "Kitchen Care", "5L", "Grill and oven cleaner"],
  ["Suma Silver", 790, "Kitchen Care", "Bottle pack", "Silver polish"],
  ["Clax 200", 3800, "Fabric Care", "5L", "Institutional laundry wash"],
  ["Clax Personril", 19800, "Fabric Care", "25L", "Professional fabric cleaning"],
  ["Clax Sonril Ultra", 6120, "Fabric Care", "25L", "Heavy stain removal"],
  ["Clax Suspend Metal", 10520, "Fabric Care", "25L", "Prevents metal deposition"],
  ["Clax Neutra 2-in-1", 5990, "Fabric Care", "25L", "Neutralizing and softening"],
  ["Clax Anti Chlor", 4990, "Fabric Care", "25L", "Removes chlorine residue"],
  ["Clax Soft", 5480, "Fabric Care", "25L", "Fabric softener"],
  ["Clax Xtrasoft", 9100, "Fabric Care", "25L", "Premium fabric softener"],
  ["Clax Crystal", 8600, "Fabric Care", "25KG bag", "Brightening whites"],
  ["Clax Supreme", 4650, "Fabric Care", "25KG bag", "Premium laundry cleaner"],
  ["Clax Ultra", 5850, "Fabric Care", "25KG bag", "Heavy duty laundry cleaner"],
  ["Clax Neutra Chlor", 4550, "Fabric Care", "25KG bag", "Chlorine neutralizer"],
  ["Clax Magic Kit", 12250, "Fabric Care", "Complete kit pack", "Stain removal kit"],
  ["Clax Magic Rust", 1319, "Fabric Care", "Bottle pack", "Rust stain remover"],
  ["ErgoTec Ninja Squeegee", 7500, "Traditional Window Cleaning", "Multiple channel sizes", "Professional squeegee"],
  ["ErgoTec Squeegee Handle", 2450, "Traditional Window Cleaning", "Ergonomic handle", "Professional squeegee handle"],
  ["VisaVersa", 2150, "Traditional Window Cleaning", "35 CM", "Washer and squeegee combo"],
  ["S-Squeegee", 1600, "Traditional Window Cleaning", "35 CM", "Standard squeegee"],
  ["Combi Window Cleaning Tool", 700, "Traditional Window Cleaning", "Standard", "Window cleaning combo tool"],
  ["Replacement Rubber Hard", 600, "Traditional Window Cleaning", "Strip pack", "Hard squeegee rubber"],
  ["Washers", 600, "Traditional Window Cleaning", "Multiple", "Window washer sleeve"],
  ["Micro Wipes", 350, "Traditional Window Cleaning", "40 x 40", "Microfiber cleaning cloth"],
  ["Scrapers", 730, "Traditional Window Cleaning", "Safety / heavy duty", "Glass scraper"],
  ["Window Cleaning Kit", 14000, "Traditional Window Cleaning", "Full kit set", "Complete cleaning set"],
  ["Telescopic Poles", 14200, "Traditional Window Cleaning", "10M", "Extension pole"]
].map(([name, price, category, size, use]) => ({ name, price, category, size, use }));

const compactItems = {
  dabur: [
    ["Dazzl Disinfectant Floor Cleaner", 500, "5Ltr", "Pleasant Fragrance"],
    ["Dazzl Glass & Household Cleaner", 60, "500ml", "Characteristic Odor"],
    ["Fem Safe Handz Hand Wash", 500, "5L", "Lemon & Cypress, Olive Oil & Peach, Saffron & Blossom"],
    ["Odonil Room Spray", 90, "220ml", "7 fragrances available"],
    ["Odonil Room Gel", 80, "75g", "Nature inspired fragrance"],
    ["Odonil Air Freshener Block", 50, "50g, 75g, 100g", "Lavender, Jasmine, Orchid, Rose"],
    ["Odonil Zipper", 45, "10g", "Lavender, Jasmine, Citrus, Rose, Daffodil, Floral Bliss"],
    ["Odomos Cream", 90, "100g", "Regular"],
    ["Odomos Cream with Almond Oil", null, "25g, 40g, 100g", "Almond Oil"],
    ["Odomos Naturals Spray", null, "80g, 120g", "Aloe Vera Based"],
    ["Odomos Liquid Vaporiser", null, "45ml", "Mosquito Protection"],
    ["Odopic Dishwash Creme", null, "500ml", "Lemon"],
    ["Dabur Vedic Suraksha Green Tea", null, "15g", "Herbal Green Tea"],
    ["Dabur Vedic Green Tea Detox Kahwa", null, "25 Tea Bags", "Kahwa"],
    ["Dabur Vedic Suraksha Black Tea", null, "15g", "Black Tea"],
    ["Dabur Vedic Tea", null, "100g, 250g, 500g", "Premium Tea"],
    ["Sani Fresh Ultra Shine Toilet Cleaner", 50, "500ml / 5Ltr", "Fresh fragrance"],
    ["Sani Fresh Toilet Cubes", 80, "300g", "12 cubes"],
    ["Odopic Dishwash Bar", 45, "500g", "Lemon"],
    ["Odopic Dishwashing Powder", 25, "1kg", "Lemon"],
    ["Real Activ 100% Orange Juice", null, "200ml, 1L", "Orange"],
    ["Real Activ Fiber+ Multi Fruit Beverage", null, "1L", "Multi Fruit"],
    ["Promise Toothpaste", null, "100g", "Clove Oil"],
    ["Meswak Toothpaste", null, "100g", "Miswak herb"]
  ],
  godrej: [
    ["Godrej Aer Car Freshener", null, "Standard Pack", "Musk After Smoke, Rich Irish Cocktail, Petal Crush Pink, Cool Surf Blue, Bright Tangy Delight, Fresh Lush Green, Sunny Citrus Blast, Fresh Forest Drizzle"],
    ["Godrej Aer Click Gel", null, "Click Gel Pack", "Bright Tangy Delight, Musk After Smoke, Fresh Lush Green, Petal Crush Pink, Rich Irish Cocktail"],
    ["Godrej Aer Room Freshener", 80, "Standard pack", "Multiple fragrances"],
    ["Godrej Aer Power Pocket", 48, "Standard pack", "Multiple variants"],
    ["Godrej Aer Aermatic", 450, "Machine pack", "Automatic air freshener"],
    ["Godrej Aer Matic Machine Refill", 190, "Refill pack", "Multiple fragrances"],
    ["Gold Flash Combi", 85, "Machine + refill", "Mosquito liquid vaporizer"],
    ["Gold Flash Refill", 75, "Refill pack", "Mosquito protection"],
    ["HIT Automatic Spray", null, "Automatic Spray Machine", "Insect Protection Spray"],
    ["HIT Mahajumbo Coil", null, "Standard Pack", "Mosquito Coil"],
    ["HIT Advance Low Smoke Coil", null, "Standard Pack", "Low Smoke Coil"],
    ["HIT Natural Neem Agarbati", null, "Standard Pack", "Neem"],
    ["Good Knight Fabric Roll-On", null, "8ml", "2 Fragrance Variants"],
    ["Cinthol Soap", null, "75gm, 100gm", "Original, Cool, Health+"],
    ["Cinthol Shaving Cream", null, "20gm, 78gm", "Sensitive, Cool Menthol, Lime Fresh"],
    ["Godrej No.1 Soap", null, "43gm, 100gm", "Saffron & Milk Cream, Rose, Lavender, Lime & Aloe Vera, Sandal & Turmeric, Coconut & Neem, Jasmine"],
    ["Mr. Magic Hand Wash", null, "200ml", "Neem & Aloe Vera"]
  ],
  walker: [
    ["Walker WESP 900ml", 125, "900ml", "Surface cleaner"],
    ["Walker WESP 4.5Ltr", 500, "4.5Ltr", "Surface cleaner"],
    ["Walker WWP", 40, "900ml", "White phenyl"],
    ["Walker WBP", null, "500ml", "Black phenyl"],
    ["Walker W C TRET", null, "200ml", "Toilet cleaner"],
    ["Walker WCF", null, "200ml", "Floor cleaner"],
    ["Walker W B DC", null, "50g, 500ml", "Dish cleaner"]
  ],
  aristo: [
    ["Dust Bin", null, "18 LTR, 25 LTR, 32 LTR, 60 LTR, 80 LTR, 100 LTR", "Bins"],
    ["Swing Bin", null, "Small, Medium, Large", "Bins"],
    ["Pedal Bin", null, "Small, Medium, Large", "Bins"],
    ["Waste Bin", null, "5 LTR, 10 LTR, 15 LTR", "Utility bins"],
    ["Storage Bucket With Flat Lid", null, "60 LTR, 80 LTR, 110 LTR", "Storage bins"],
    ["Laundry Bin", null, "45.5 LTR, 54 LTR, 61.5 LTR, 63.5 LTR", "Utility bins"],
    ["Dyna Drums", null, "25 LTR, 32 LTR, 60 LTR, 80 LTR, 100 LTR", "Storage bins"]
  ],
  reckitt: [
    ["Lizol Disinfectant Surface Cleaner", 200, "1 LTR", "Citrus, Floral, Lavender"],
    ["Harpic Disinfectant Toilet Cleaner", 198, "1 LTR", "Original"],
    ["Harpic Bathroom Cleaner", 190, "1 LTR", "Lemon, Floral"],
    ["Airwick Freshmatic Autospray Kit", 470, "Standard", "Multiple fragrances"],
    ["Teepol B-300 Industrial Cleaner", 1100, "Standard", "Neutral"]
  ],
  dettol: [
    ["Dettol Antiseptic Liquid", 390, "1 LTR / 5 LTR", "Fresh pine"],
    ["Dettol Antiseptic Hand Rub", null, "500 ML", "Original"],
    ["Dettol Liquid Handwash", 40, "175ml / 650ml / 875ml / 5Ltr", "Original"],
    ["Dettol Kitchen Gel", null, "Standard", "Lemon, Lime"],
    ["Dettol Multi Use Skin And Surface Wipes", null, "80 wipes pack", "Original, Floral"]
  ],
  asper: [
    ["Eco Urinal Blocks BLUO", 150, "Standard urinal block", "Waterless urinal solution", "/products/eco-urinal-blocks-bluo.png"]
  ]
};

const rootsNames = [
  "Roots Flipper+", "RootsSweep B70", "RootsSweep RB100", "RootsSweep RB120/RD120", "Rhino RD160",
  "Rhino RD180", "Roots RSM1000", "Roots RSM5000", "Roots RSB6000", "Roots RSR6000",
  "Macro M40 Plus", "Macro M60 Plus", "Roots RSRW6000E/9500E", "Wizzard Series", "RootsScrub E4043",
  "RootsScrub E-Series", "RootsScrub B-Series", "RootsScrub E/B6060/B4560", "RootsScrub BT4545/6050",
  "RootsScrub C-Series", "RootsScrub RB650/750/850", "RootsScrub RB800/950", "RootsScrub RB800 C",
  "Combi 5", "i-Scrub 21B", "RootsScrub SD430", "RootsScrub HD430", "Orbis Duo 200/400",
  "Orbis UHS1500", "RootsScrub E4550 ES", "RootsVac BP5", "RocketVac XP", "Topper 215/515",
  "Topper 429/440", "Mistral 202", "Mistral 802", "Roots DG30/70", "IVC 100 HD", "IVC Oil 200",
  "Roots RSV5000", "JET E100/120", "JET E130/170", "7 Series 767", "Hydroblast 200H Plus",
  "Hydroblast 250C Plus", "B70 CarpetSweep", "Smart Care Trio", "Hydromist 20 HD", "Cleanserv VU4",
  "MK5", "Eze Mop Set", "Eze Mop Refill"
].map((name) => ({ name, price: null, category: "Roots machinery and equipment", size: "Model / size as supplied" }));

const bhavyNames = [
  ["Italian Cup Mop Natural 250 Gms", null], ["Box Mop Natural 300 Gms", 10.5],
  ["New Zealand Cup Mop 350 Gms", null], ["Australian Cup Mop 400 Gms", null],
  ["Clip Mop 6 Inch Natural 300 Gms", null], ["Clip Mop 9 Inch Natural 350 Gms", null],
  ["Dry Mops", 280], ["Dry Mop 18 Inch Refill Only", 140], ["Floor Wiper", 65],
  ["MS Mop Stick 4 Ft Regular", 50], ["MS Mop Stick 4 Ft Heavy Duty", 55],
  ["Microfiber Cloth Pillow Pack", 30], ["Wet Mop Refill", 50], ["Wet Mop Set", 140],
  ["Check Duster", 10], ["Floor Duster", 14], ["Glass Duster", 14], ["Yellow Duster", 10],
  ["Dust Pan", 25], ["Carpet Brush", 60], ["Urinal Screen", 100], ["Plastic Soft Broom", 80],
  ["Plastic Hard Broom", 60], ["Toilet Brush", 30], ["Dry Mop Set Blue", 250],
  ["Toilet Brush Round", 40], ["Bleaching Liquid", 20], ["Vim Bar Soap", 8.4],
  ["Lifebuoy Soap", 25], ["Go Green Garbage Bag", 30]
].map(([name, price]) => ({ name, price, category: "Bhavy Traders housekeeping supply" }));

const mrinmoyeeNames = [
  ["Fan Blade Brush / Round Dust Brush", 300], ["Waist Tube Brush / Flexible Cob Web Brush", 300],
  ["Glass Cleaning Combo", 300], ["Glass Squeegee", 225], ["Glass Scraper", 175],
  ["Glass Washer", 175], ["Caddy Basket", 250], ["Microfiber Cloth 300gsm", 40],
  ["Microfiber Cloth 250gsm", 30], ["Spray Bottle", 40], ["Telescopic Pole 3mtr", 800],
  ["Telescopic Pole 4.5mtr", 1000], ["Telescopic Pole 6mtr", 1800], ["Telescopic Pole 9mtr", 2500],
  ["Telescopic Pole 11mtr", 3000], ["Floor Wiper Double Blade 45cm", 150],
  ["Floor Wiper Double Blade 55cm", 180], ["Floor Wiper Double Blade 75cm", 250],
  ["Floor Wiper Single Blade 50cm", 150], ["Floor Brush 18 Inch", 500], ["Floor Brush 24 Inch", 550],
  ["Hard Brush 10 Inch", 150], ["Soft Brush 10 Inch", 150], ["Dry Mop Frame 40cm", 95],
  ["Dry Mop Frame 60cm", 105], ["Dry Mop Refill 40cm", 75], ["Dry Mop Refill 60cm", 105],
  ["Microfiber Dry & Wet Mop 40cm", 750], ["Microfiber Dry & Wet Mop 60cm", 975],
  ["Wet Mop Clip", 35], ["Cotton Wet Mop Refill Looped 350gm", 80],
  ["Cotton Wet Mop Refill Looped 300gm", 70], ["Cotton Wet Mop Refill Cut End 300gm", 75],
  ["Wet Mop Refill Microfiber", 400], ["Caution Sign", 250], ["Lobby Dust Pan Set", 450],
  ["Aluminium Handle", 150], ["Metal Handle", 50], ["Hand Dust Pan", 25], ["Hand Scrubber", 40],
  ["Toilet Brush", 40], ["Mop Hanger", 550]
].map(([name, price]) => ({ name, price, category: "Mrinmoyee cleaning tools" }));

const scotchBriteNames = [
  "Silver Sparks", "Scrub Sponge", "Super Strong", "Antibacterial Scrub Pad", "Stainless Steel Scrub",
  "Power Scrub", "Non-Scratch Scrub", "Scrub Net Sponge", "Sponge Wipe", "Bathroom Wipe",
  "Kitchen Wipe", "Multipurpose Wipe", "Polishing Wipe", "Kitchen Scrubby Wipe", "Floor Cleaning Cloth",
  "Premium Kitchen Towel", "Dual Blade Kitchen Wiper", "Squeegee", "Aloe Vera Coated Gloves",
  "Heavy Duty Household Gloves", "Kitchen Gloves", "Dishwand Scrubber", "Household Scrubber Brush",
  "Handy Scrubber Brush", "Kitchen Sink Brush", "Bottle Brush", "Lint Roller", "Broom",
  "Hands-Free Mop", "Microfiber Flat Mop", "Footlock Mop", "Microfiber Strip Mop", "Cotton Mop",
  "Butterfly Mop", "2-in-1 Spin Mop", "Jumper Spin Mop", "Floor Squeegee", "Bathroom Squeegee",
  "Tough Scrubber Brush", "Bathroom Scrubber Brush", "Premium Toilet Brush", "Toilet Brush Double Hockey",
  "Toilet Brush Round Holder", "Toilet Brush Single Hockey"
].map((name) => ({ name, price: null, category: "Scotch-Brite housekeeping products" }));

const threeMNames = [
  "Nomad Terra Loop", "Nomad Terra Z-Web", "Nomad Aqua", "Nomad Modular",
  "3M Safety Walk General Purpose Tread", "3M Safety Walk Medium Resilient Tread",
  "3M Safety Walk Fine Resilient Tread", "3M Safety Walk Conformable Tread", "Luminescent Tape",
  "3M Oil Trap Matting System", "3M Clean Walk Mat", "3M Cleaning Chemicals", "3M Floor Pads",
  "3M Sharpshooter", "3M Easyscrub Express", "3M Stainless Steel Cleaner", "3M Fasara Decorative Films",
  "3M Safety & Privacy Glass Films", "3M Glass Decor Films", "3M Writing Surface Films",
  "DI-NOC Architectural Surface Film"
].map((name) => ({ name, price: null, category: "3M work area and cleaning solutions" }));

const mistItems = [
  ["GAB 350ML Pearl White", "350 ML", "Wall Mounted Bottle System"],
  ["GAS 350ML Pearl White", "350 ML", "Wall Mounted Bottle System"],
  ["GAS 350ML Natural Translucent", "350 ML", "Wall Mounted Bottle System"],
  ["GAB 350ML Natural Translucent", "350 ML", "Wall Mounted Bottle System"],
  ["GAS 350ML Black", "350 ML", "Wall Mounted Bottle System"],
  ["GAB 350ML Black", "350 ML", "Wall Mounted Bottle System"],
  ["GAR 400ML Black", "400 ML", "Wall Mounted Bottle System"],
  ["Customized Color Bottle", "350 ML", "Wall Mounted Bottle System"],
  ["DT 500 Soap Dispenser", "500 ML", "Soap Dispenser"],
  ["DT 1000 Soap Dispenser", "1000 ML", "Soap Dispenser"],
  ["DP 350 Soap Dispenser", "350 ML", "Soap Dispenser"],
  ["DP 350 2 IN 1 Soap Dispenser", "350 ML", "Soap Dispenser"],
  ["DP 350 3 IN 1 Soap Dispenser", "350 ML", "Soap Dispenser"],
  ["LS 350 Soap Dispenser", "350 ML", "Soap Dispenser"],
  ["LS 350 2 IN 1 Soap Dispenser", "350 ML", "Soap Dispenser"],
  ["LS 500 Soap Dispenser", "500 ML", "Soap Dispenser"],
  ["LS 1000 Soap Dispenser", "1000 ML", "Soap Dispenser"],
  ["LS 250 2 IN 1 Soap Dispenser", "250 ML", "Soap Dispenser"],
  ["FS 1000 Foam Dispenser", "1000 ML", "Foam Dispenser"],
  ["AG-GEL Automatic Dispenser", "1000 ML", "Automatic Soap / Foam / Spray Dispenser"],
  ["OAG-GEL Automatic Dispenser", "1000 ML", "Automatic Soap / Foam / Spray Dispenser"],
  ["AGRC-GEL Automatic Soap Dispenser", "800 ML", "Automatic Foam & Spray Soap Dispenser"],
  ["MG-450 Gel Foam Spray Manual", "450 ML", "Manual Soap Dispenser"],
  ["MG-1000 Gel Foam Spray Manual", "1000 ML", "Manual Soap Dispenser"],
  ["AGRC-GEL Manual Soap Dispenser", "800 ML", "Foam & Spray Manual Soap Dispenser"],
  ["WF-64 Soap Dispenser", "500 ML", "Soap Dispenser"],
  ["WF-64 Elbow Soap Dispenser", "500 ML", "Soap Dispenser"],
  ["WF-65 Soap Dispenser", "1000 ML", "Soap Dispenser"],
  ["DC-800 Soap Dispenser", "800 ML", "Soap Dispenser"],
  ["TLS 500 Soap Dispenser", "500 ML", "Soap Dispenser"],
  ["TLS 250 Soap Dispenser", "300 ML", "Soap Dispenser"],
  ["MC 300 AB/PP M Fold Towel Dispenser", "Standard", "Towel Dispenser"],
  ["MJ 450 AB/PP M Fold Towel Dispenser", "Standard", "Towel Dispenser"],
  ["HBT 500 Folded Toilet Tissue Dispenser", "Standard", "Toilet Tissue Dispenser"],
  ["TR MINI 200 Toilet Roll Tissue Dispenser", "Mini 200", "Toilet Roll Tissue Dispenser"],
  ["JRT 25 AB/PP Jumbo Toilet Roll Tissue Dispenser", "Jumbo 25", "Toilet Roll Tissue Dispenser"],
  ["TSC 100 Toilet Seat Cover Dispenser", "Standard", "Toilet Seat Cover Dispenser"],
  ["KT Stand Kitchen Roll Dispenser", "Standard", "Kitchen Roll Dispenser"],
  ["PCH 70 Paper Cup Holder", "Standard", "Cup Holder"],
  ["AL-202 Autocut HRT Dispenser", "L277 x W183 x H340", "Tissue Roll Dispenser"],
  ["AL-201 Autocut HRT Dispenser", "L277 x W230 x H380", "Tissue Roll Dispenser"],
  ["AL-303 Automatic Sensor HRT Dispenser", "L284 x W195 x H290", "Automatic Tissue Dispenser"],
  ["CPT 500 Center Pull Toilet Tissue Dispenser", "L160 x W210 x H240", "Toilet Tissue Dispenser"],
  ["HD 1800 Automatic Hand Dryer", "Standard", "Hand Dryer"],
  ["MWT 50 Ltrs.", "50 LTR", "Wringer Trolley"],
  ["CBT 30 Ltrs. (18+12)", "30 LTR", "Bucket Trolley"],
  ["FBT 50 Ltrs. 25*2 Bucket Trolley", "50 LTR", "Bucket Trolley"],
  ["FBT 75 Ltrs. 25*3 Bucket Trolley", "75 LTR", "Bucket Trolley"],
  ["TR 10 IN 1", "2500 Pulls / 2 Ply", "Tissue Roll"],
  ["Kitchen Towel 4 Ply", "200 Pulls", "Kitchen Towel"],
  ["TR 4 IN 1", "1800 Pulls / 2 Ply", "Tissue Roll"],
  ["Singles 30 x 30 x 1 Ply", "100 Pulls", "Napkin Tissue"],
  ["Puffs 30 x 30 x 2 Ply", "50 Pulls", "Napkin Tissue"],
  ["Dinner 40 x 40 x 2 / 4 Ply", "50 Pulls", "Dinner Napkin"],
  ["Facial Tissue", "100 Pulls / 2 Ply", "Facial Tissue"],
  ["Pop-up Napkin 2 Ply", "125 Pulls", "Pop-up Napkin"],
  ["V Fold Towel", "150 Pulls / 1 Ply", "Paper Towel"],
  ["M Fold Towel", "125 / 150 Pulls / 1 Ply", "Paper Towel"],
  ["Roll Small / Jumbo", "1 / 2 / 3 Ply", "Tissue Roll"],
  ["FT 50 Facial Tissue Dispenser", "50 Pulls", "Facial Tissue Dispenser"],
  ["FT 100 Facial Tissue Dispenser", "100 Pulls", "Facial Tissue Dispenser"],
  ["FT 200 Facial Tissue Dispenser", "200 Pulls", "Facial Tissue Dispenser"],
  ["WT 250 Facial Tissue Dispenser", "250 Pulls", "Facial Tissue Dispenser"],
  ["WT 125 Popup Napkin Dispenser", "125 Pulls", "Napkin Dispenser"],
  ["LF 100 Low Fold Napkin Dispenser", "Standard", "Napkin Dispenser"],
  ["ABS 125 Popup Napkin Dispenser", "125 Pulls", "Napkin Dispenser"],
  ["LAB 125 Popup Napkin Lock Case Pack", "125 Pulls", "Napkin Dispenser"],
  ["LCD 100 Aerosol Dispenser", "Standard", "Aerosol Dispenser"],
  ["LED 100 Aerosol Dispenser", "Standard", "Aerosol Dispenser"],
  ["LED 250 Aerosol Dispenser", "Standard", "Aerosol Dispenser"]
].map(([name, size, category]) => ({
  name,
  price: null,
  size,
  category,
  categorySlug: /tissue|towel|napkin|roll|paper/i.test(category) ? "paper-hygiene" : "dispensers-washroom",
  description: `${name} from the Mist / Elegant Hygiene catalogue. Price is RFQ Based because no price was supplied.`
}));

const uploadedProducts = [
  ...galaItems.map((item, index) => makeProduct("gala", item, index)),
  ...taskiItems.map((item, index) => makeProduct("taski", item, index)),
  ...Object.entries(compactItems).flatMap(([brandKey, items]) =>
    items.map(([name, price, size, variant, imagePath], index) => makeProduct(brandKey, { name, price, size, variant, imagePath }, index))
  ),
  ...rootsNames.map((item, index) => makeProduct("roots", item, index)),
  ...bhavyNames.map((item, index) => makeProduct("bhavy-traders", item, index)),
  ...mrinmoyeeNames.map((item, index) => makeProduct("mrinmoyee", item, index)),
  ...scotchBriteNames.map((item, index) => makeProduct("scotch-brite", item, index)),
  ...threeMNames.map((item, index) => makeProduct("3m", item, index)),
  ...mistItems.map((item, index) => makeProduct("mist", item, index))
];

const uploadedBrandProfiles = Object.values(brandDefaults).map((brand) => ({
  slug: brand.brandSlug,
  name: brand.brand,
  logoPath: brand.logoPath,
  summary: `${brand.brand} products from the uploaded Bhavy Traders housekeeping supply catalogue.`,
  categorySlugs: [],
  productSlugs: [],
  catalogLinks: resolveCatalogLinks(brand.catalogLinks ?? [])
}));

export {
  uploadedBrandProfiles,
  uploadedProducts
};
