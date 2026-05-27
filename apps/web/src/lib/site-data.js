import {
  brandProfiles,
  categories,
  products
} from "@/lib/catalog-data";
import { labelToSlug } from "@/lib/utils";
const company = {
  name: "Bhavy Traders",
  founded: "1 April 2014",
  tagline: "Industrial Cleaning & Hygiene Solutions Platform",
  shortTagline: "Commercial cleaning, hygiene, floor care, laundry, PPE, air care, waste solutions, and hospitality supply partner.",
  email: "bhavytraders2015@gmail.com",
  phone: "+91 84016 67272",
  salesEmail: "bhavytraders2015@gmail.com",
  supportEmail: "bhavytraders2015@gmail.com",
  inquiryEmail: "bhavytraders2015@gmail.com",
  salesPhone: "+91 84016 67272",
  supportPhone: "+91 84016 67272",
  inquiryPhone: "+91 84016 67272",
  location: "S.K. Tile Compound, Sarkhej, Ahmedabad, Gujarat",
  supportHours: "Monday to Saturday, 9:30 AM to 7:00 PM",
  intro: "Bhavy Traders supplies commercial cleaning systems, hygiene products, food and beverage sanitation chemicals, floor care solutions, laundry chemicals, hand hygiene systems, paper products, garbage bags, janitorial equipment, and hospitality support lines with doorstep delivery and application training.",
  about: "Bhavy Traders serves institutional and industrial customers across healthcare, hospitality, retail, manufacturing, food service, and facility management. The business focuses on operational efficiency, safety, sustainability, product availability, and faster delivery support.",
  differentiators: [
    "Institutional and industrial supply expertise across healthcare, hospitality, retail, food service, and manufacturing.",
    "Fleet-backed delivery operations for faster replenishment across Ahmedabad, Gujarat, and nearby industrial zones.",
    "Safety and application training support to improve chemical handling, housekeeping consistency, and operational compliance."
  ]
};
const supportChannels = [
  {
    title: "Sales & Quotations",
    description: "Use this for product pricing, bulk order planning, dealer pricing, and enterprise quotation discussions.",
    phone: company.salesPhone,
    email: company.salesEmail
  },
  {
    title: "Support & Repeat Orders",
    description: "Use this for order follow-up, invoice support, repeat purchase assistance, and account servicing.",
    phone: company.supportPhone,
    email: company.supportEmail
  },
  {
    title: "General Inquiry",
    description: "Use this for product discovery, category availability, distributor interest, and business introduction calls.",
    phone: company.inquiryPhone,
    email: company.inquiryEmail
  }
];
const industries = [
  "Healthcare & Hospitals",
  "Hotels & Hospitality",
  "Institutional Laundry",
  "Manufacturing & Engineering",
  "Retail & Food Service",
  "Corporate Facilities",
  "Education Campuses",
  "Facility Management Contractors",
  "Public Washroom Maintenance",
  "Hospitality Amenities & Gifting"
];
const industryDetails = {
  "Healthcare & Hospitals": {
    summary: "Hand hygiene systems, surface chemicals, paper consumables, touch-free dispensers, PPE, and housekeeping support for hospitals and clinics.",
    categorySlugs: ["chemical-products", "paper-hygiene", "dispensers-washroom", "ppe-safety"]
  },
  "Hotels & Hospitality": {
    summary: "Floor care, room-care chemicals, amenities, laundry support, washroom consumables, and housekeeping tools for hotel operations.",
    categorySlugs: ["machinery-equipment", "hospitality-amenities", "paper-hygiene", "brushware-tools"]
  },
  "Institutional Laundry": {
    summary: "Detergents, boosters, sanitizers, and repeat-supply support for hospitality and healthcare laundry programs.",
    categorySlugs: ["chemical-products"]
  },
  "Manufacturing & Engineering": {
    summary: "Shop-floor hygiene, utility cleaning, degreasing, PPE, and machine-support products for industrial maintenance teams.",
    categorySlugs: ["machinery-equipment", "chemical-products", "ppe-safety"]
  },
  "Retail & Food Service": {
    summary: "Front-of-house cleaning, food-safe chemicals, fragrance control, paper products, and daily maintenance supplies for stores and food counters.",
    categorySlugs: ["food-grade-chemicals", "paper-hygiene", "air-care-pest-control"]
  },
  "Corporate Facilities": {
    summary: "Washroom systems, pantry chemicals, housekeeping tools, garbage bags, and recurring facility maintenance procurement.",
    categorySlugs: ["paper-hygiene", "dispensers-washroom", "waste-management-liners"]
  },
  "Education Campuses": {
    summary: "Washroom supplies, sanitation chemicals, paper consumables, and housekeeping tools for schools, colleges, and campus facilities.",
    categorySlugs: ["paper-hygiene", "chemical-products", "brushware-tools"]
  },
  "Facility Management Contractors": {
    summary: "Fast-moving janitorial stock, machines, chemicals, consumables, and service-ready supply bundles for FM teams.",
    categorySlugs: ["machinery-equipment", "chemical-products", "brushware-tools", "waste-management-liners"]
  },
  "Public Washroom Maintenance": {
    summary: "Soap dispensers, hand dryers, jumbo tissue systems, urinal care, and odor-control solutions for high-footfall restrooms.",
    categorySlugs: ["dispensers-washroom", "paper-hygiene", "air-care-pest-control"]
  },
  "Hospitality Amenities & Gifting": {
    summary: "Guest kits, grooming sets, deodorants, fragrances, and branded welcome-pack supply for hospitality and corporate gifting needs.",
    categorySlugs: ["hospitality-amenities", "air-care-pest-control"]
  }
};
const industryProfiles = industries.map((name) => {
  const slug = labelToSlug(name);
  const detail = industryDetails[name] ?? { summary: company.about, categorySlugs: [] };
  const matchingProducts = products.filter((product) => {
    const normalizedIndustry = name
      .replace(" & Hospitals", "")
      .replace("Hotels & ", "")
      .replace("Retail & ", "")
      .replace("Education ", "")
      .replace("Public ", "");

    return product.industry.some((item) => {
      const itemLabel = item.toLowerCase();
      const nameLabel = name.toLowerCase();
      return (
        itemLabel.includes(normalizedIndustry.toLowerCase()) ||
        nameLabel.includes(itemLabel) ||
        itemLabel.includes(nameLabel)
      );
    });
  });

  return {
    name,
    slug,
    summary: detail.summary,
    categorySlugs: detail.categorySlugs,
    productCount: matchingProducts.length,
    productSlugs: matchingProducts.map((product) => product.slug)
  };
});
const contentPages = {
  careers: {
    title: "Careers at Bhavy Traders",
    lead: "Join a growing industrial hygiene and facility supply business serving hospitals, hotels, industries, and institutional buyers.",
    sections: [
      {
        title: "Who we hire",
        body: "We build teams across sales, procurement, warehouse operations, customer support, application training, delivery coordination, and enterprise account management."
      },
      {
        title: "What matters here",
        body: "Reliability, product understanding, safety discipline, and a service-first mindset matter more than flashy resumes because our buyers depend on continuity and trust."
      },
      {
        title: "Open roles",
        body: "Sales Executive, Key Account Coordinator, Warehouse & Inventory Associate, Procurement Support, Delivery Coordinator, and Service Coordinator roles can be published through the admin CMS and hiring workflow."
      }
    ]
  },
  distributor: {
    title: "Become a Distributor",
    lead: "Partner with Bhavy Traders to expand product reach across territories with structured pricing, mapped accounts, and dealer support.",
    sections: [
      {
        title: "Ideal partner profile",
        body: "Dealers, janitorial supply businesses, institutional channel partners, hygiene product distributors, and territory operators with B2B selling capability and service reach."
      },
      {
        title: "Program support",
        body: "Territory assignment, dealer pricing slabs, product onboarding, brand collateral, quotation support, and lead routing based on geography and industry."
      },
      {
        title: "Approval flow",
        body: "Applications are reviewed by sales operations, commercial leadership, and business support before a margin structure, target band, and territory mapping are approved."
      }
    ]
  },
  safety: {
    title: "Safety & Training Services",
    lead: "Bhavy Traders supports safer, more consistent product usage with training aligned to facility teams and audit environments.",
    sections: [
      {
        title: "Training scope",
        body: "Chemical dilution control, PPE use, janitorial workflow, washroom hygiene routines, food-contact sanitation procedures, machine operation basics, and housekeeping deployment methods."
      },
      {
        title: "Audience",
        body: "Housekeeping teams, hospital hygiene supervisors, hotel operations teams, pantry and kitchen staff, and industrial facility maintenance crews."
      },
      {
        title: "Outcome",
        body: "Better chemical handling, reduced misuse, cleaner documentation, improved SOP adherence, and more predictable hygiene outcomes."
      }
    ]
  },
  certifications: {
    title: "Certifications & Compliance",
    lead: "Industrial buyers need documentation, traceability, and process confidence. The platform is built to support compliant procurement.",
    sections: [
      {
        title: "Document support",
        body: "Product technical data sheets, MSDS, quotation attachments, catalog downloads, tax invoices, delivery challans, and product-specific supporting documents are mapped inside the catalog and order system."
      },
      {
        title: "Commercial compliance",
        body: "GST billing, SKU discipline, pricing controls, role-based approvals, audit logs, and customer account mapping are built into the platform structure."
      },
      {
        title: "Operational alignment",
        body: "Product records can be mapped to industries, warehouses, reorder rules, tags, and training notes so supply decisions stay accountable and reviewable."
      }
    ]
  }
};
const legalPages = {
  terms: {
    title: "Terms & Conditions",
    items: [
      "All quotations, pricing, and delivery commitments are subject to availability, approved commercial terms, and applicable GST.",
      "Bulk and institutional orders may require purchase orders, credit review, or account approval before dispatch.",
      "Technical application guidance does not replace the customer's responsibility to validate product suitability for their operating environment.",
      "Dealer pricing, territory allocation, and account ownership remain subject to written approval and periodic review."
    ]
  },
  privacy: {
    title: "Privacy Policy",
    items: [
      "Bhavy Traders collects business and user information necessary for quotations, order fulfillment, account management, invoicing, and service communication.",
      "Information shared for RFQs, distributor onboarding, and institutional purchasing is used for commercial evaluation, compliance review, and service delivery.",
      "Access to customer, order, pricing, and account data is restricted using role-based permissions and audit controls within the platform.",
      "Customers may request updates to company profile details, address data, or authorized user records through account administration flows."
    ]
  },
  returns: {
    title: "Return & Refund Policy",
    items: [
      "Returns for chemicals, hygiene consumables, safety items, and other regulated products are subject to product condition, seal integrity, shelf-life, and batch acceptance criteria.",
      "Machinery returns and exchanges are handled through inspection, service review, and manufacturer or distributor policy alignment where applicable.",
      "Any return request must be raised through the support workflow with invoice details, batch references, photos, and the reason for return.",
      "Refund timelines depend on product type, inspection outcome, and whether the order was fulfilled against standard stock, special procurement, or contract pricing."
    ]
  }
};
const blogPosts = [
  {
    slug: "hygiene-procurement-playbook-for-hospitals",
    title: "A Hygiene Procurement Playbook for Hospitals and Healthcare Facilities",
    excerpt: "How to balance hand hygiene, washroom systems, PPE, paper products, and recurring chemical supply without operational gaps.",
    body: [
      "Healthcare procurement teams need continuity across sanitizers, washroom paper, touch-free hardware, cleaning chemicals, waste bags, and PPE issue systems.",
      "Mapping products by department and criticality helps avoid stockouts and creates better reorder triggers for high-risk hygiene zones.",
      "Role-based approval workflows and invoice traceability become important when chemical supply, housekeeping contracts, and facility budgets intersect."
    ]
  },
  {
    slug: "how-hotels-can-standardize-housekeeping-supplies",
    title: "How Hotels Can Standardize House Keeping Supplies Across Departments",
    excerpt: "A cleaner procurement model for floor care, laundry, washrooms, amenities, and guest-facing hygiene systems.",
    body: [
      "Hotels often buy paper products, laundry chemistry, room-care chemicals, janitorial hardware, garbage bags, and air-care products from fragmented vendors.",
      "Standardizing categories, approved brands, and reorder schedules reduces leakages and makes shift-based housekeeping easier to manage.",
      "A repeat-order dashboard with quote history and invoice access helps permanent accounts move faster without sacrificing control."
    ]
  },
  {
    slug: "industrial-cleaning-chemicals-documentation-checklist",
    title: "Industrial Cleaning Chemicals Documentation Checklist",
    excerpt: "What procurement, EHS, and operations teams should ask for before onboarding a cleaning chemical program.",
    body: [
      "Industrial buyers should insist on product specifications, GST alignment, MSDS, use instructions, and the exact pack sizes being quoted.",
      "Warehouse mapping, reorder bands, and approved usage areas help reduce misuse and make internal audits easier.",
      "When teams combine documentation discipline with training, chemical programs become safer and more cost-efficient over time."
    ]
  }
];
const faqs = [
  {
    question: "Can Bhavy Traders handle both retail and institutional orders?",
    answer: "Yes. The platform supports retail ordering, bulk procurement, quotation-led institutional purchases, dealer pricing, and repeat ordering for permanent accounts."
  },
  {
    question: "Do you support GST invoices and company billing?",
    answer: "Yes. GST details, corporate billing addresses, purchase-order uploads, and invoice center workflows are part of the account and order system."
  },
  {
    question: "Can hospitals and hotels request custom pricing?",
    answer: "Yes. RFQ and contract pricing workflows allow institutional buyers to request tailored commercial terms, delivery schedules, and recurring supply structures."
  },
  {
    question: "Are product documents such as MSDS and technical sheets available?",
    answer: "Yes. Products can carry technical data sheets, MSDS files, brochures, brand catalogs, and supporting documentation based on the item and supplier brand."
  },
  {
    question: "Can I download the supplied brand catalogs?",
    answer: "Yes. Brand pages can expose downloadable catalogs such as Godrej, Gebi, Go Green garbage bags, and Park Avenue hospitality grooming references."
  }
];
const portalRoles = {
  "registered-customer": {
    title: "Registered Customer Workspace",
    summary: "Browse products, request quotes, manage addresses, place repeat orders, and download invoices.",
    focus: [
      "Profile and GST details",
      "Saved addresses and billing profiles",
      "Past orders, favorites, and support tickets"
    ]
  },
  "permanent-customer": {
    title: "Permanent Account Dashboard",
    summary: "Purpose-built for recurring buyers with credit controls, account manager visibility, and scheduled restocking workflows.",
    focus: [
      "Repeat order center",
      "Credit limit and due tracking",
      "Contract pricing and account manager contact"
    ]
  },
  "dealer-distributor": {
    title: "Dealer / Distributor Console",
    summary: "Channel operations with territory mapping, dealer pricing, brand programs, and routed opportunities.",
    focus: [
      "Dealer margin and price slabs",
      "Territory and lead assignment",
      "Brand catalog and distributor onboarding"
    ]
  },
  "sales-executive": {
    title: "Sales Executive Workspace",
    summary: "Lead follow-up, quotation generation, account mapping, and reminder-driven commercial execution.",
    focus: [
      "Lead pipeline and reminders",
      "Quotation builder and status tracking",
      "Customer visit and follow-up records"
    ]
  },
  admin: {
    title: "Admin Operations Hub",
    summary: "Operational oversight across products, inventory, quotations, invoices, customer support, and team controls.",
    focus: [
      "Inventory and warehouse controls",
      "Product, customer, and staff management",
      "Invoicing, support, and notifications"
    ]
  },
  "super-admin": {
    title: "Super Admin Control Tower",
    summary: "Enterprise-level visibility over roles, audit logs, finance, supplier planning, and system configuration.",
    focus: [
      "Role permission matrix and audit logs",
      "Revenue, vendor, and backup controls",
      "System settings and policy governance"
    ]
  }
};
function getCategory(slug) {
  return categories.find((item) => item.slug === slug);
}
function getProduct(slug) {
  return products.find((item) => item.slug === slug);
}
function getProductsByCategory(categorySlug) {
  return products.filter((product) => product.categorySlug === categorySlug);
}
function getBrand(slug) {
  return brandProfiles.find((brand) => brand.slug === slug);
}
function getProductsByBrand(brandSlug) {
  return products.filter((product) => product.brandSlug === brandSlug);
}
function getIndustry(slug) {
  return industryProfiles.find((industry) => industry.slug === slug);
}
function getProductsByIndustry(industrySlug) {
  const industry = getIndustry(industrySlug);
  if (!industry) {
    return [];
  }
  return products.filter((product) => industry.productSlugs.includes(product.slug));
}
export {
  blogPosts,
  brandProfiles,
  categories,
  company,
  contentPages,
  faqs,
  getBrand,
  getCategory,
  getIndustry,
  getProduct,
  getProductsByBrand,
  getProductsByCategory,
  getProductsByIndustry,
  industryProfiles,
  industries,
  legalPages,
  portalRoles,
  products,
  supportChannels
};
