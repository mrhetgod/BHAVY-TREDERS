import { categories, products, supportChannels } from "@/lib/site-data";

function getProductBySlug(slug) {
  const product = products.find((item) => item.slug === slug);
  if (!product) {
    throw new Error(`Product not found for slug: ${slug}`);
  }
  return product;
}

const featuredProductSlugs = [
  "dettol-hand-sanitizer-5l",
  "taski-ergodisc-floor-polisher",
  "real-premium-jumbo-roll",
  "gebi-super-spin-mop-steel-spinner",
  "go-green-garbage-bag-standard",
  "park-avenue-essential-grooming-kit"
];

const heroCategories = categories.slice(0, 6);
const repeatOrderProducts = featuredProductSlugs.slice(0, 3).map(getProductBySlug);

const checkoutSteps = [
  { id: "cart", label: "Cart Review", note: "Validate pack size and quantity" },
  { id: "address", label: "Shipping Address", note: "Choose delivery destination" },
  { id: "billing", label: "Billing & GST", note: "Confirm company and tax details" },
  { id: "delivery", label: "Delivery & Shipping", note: "Select dispatch preference" },
  { id: "payment", label: "Payment Method", note: "Cash on Delivery during launch" },
  { id: "review", label: "Review Order", note: "Confirm order details" }
];

const shippingOptions = [
  {
    name: "Standard Delivery",
    description: "3 to 5 working days across Ahmedabad and surrounding zones",
    price: 0
  },
  {
    name: "Express Delivery",
    description: "1 to 2 working days for urgent institutional replenishment",
    price: 0
  },
  {
    name: "Scheduled Delivery",
    description: "Delivery slot coordinated with the receiving location",
    price: 0
  }
];

const accountNavigation = [
  { href: "/account", label: "Dashboard", icon: "dashboard" },
  { href: "/account/cart", label: "Cart", icon: "orders" },
  { href: "/account/orders", label: "My Orders", icon: "orders" },
  { href: "/account/wishlist", label: "Wishlist", icon: "products" },
  { href: "/account/bulk-orders", label: "Bulk Order", icon: "bulkOrders" },
  { href: "/account/inquiry", label: "Inquiry", icon: "support" },
  { href: "/account/quotes", label: "Quotes", icon: "quotes" },
  { href: "/account/invoices", label: "Invoices", icon: "invoice" },
  { href: "/account/security", label: "Security", icon: "security" },
  { href: "/account/profile", label: "Profile & Addresses", icon: "profile" }
];

const adminNavigation = [
  { href: "/admin", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/orders", label: "Orders", icon: "orders" },
  { href: "/admin/bulk-orders", label: "Bulk Orders", icon: "bulkOrders" },
  { href: "/admin/request-quotes", label: "Request Quotes", icon: "quotes" },
  { href: "/admin/invoices", label: "Invoices", icon: "invoice" },
  { href: "/admin/products", label: "Products", icon: "products" },
  { href: "/admin/customers", label: "Customers", icon: "customers" },
  { href: "/admin/leads", label: "Requests", icon: "leads" },
  { href: "/admin/security", label: "Security", icon: "security" },
  { href: "/admin/payments", label: "COD Status", icon: "payments" },
  { href: "/admin/inventory", label: "Inventory", icon: "inventory" },
  { href: "/admin/categories", label: "Categories", icon: "category" },
  { href: "/admin/brands", label: "Brands", icon: "brand" },
  { href: "/admin/suppliers", label: "Suppliers", icon: "supplier" },
  { href: "/admin/reports", label: "Reports", icon: "reports" }
];

const supportHighlights = supportChannels.map((channel) => ({
  title: channel.title,
  detail: `${channel.phone} | ${channel.email}`
}));

export {
  accountNavigation,
  adminNavigation,
  checkoutSteps,
  featuredProductSlugs,
  heroCategories,
  repeatOrderProducts,
  shippingOptions,
  supportHighlights
};
