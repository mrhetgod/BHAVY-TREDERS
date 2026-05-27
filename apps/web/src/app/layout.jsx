import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { company } from "@/lib/site-data";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";
import { ToastProvider } from "@/components/toast-provider";

const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Bhavy Traders | Industrial Cleaning & Hygiene Solutions",
    template: "%s | Bhavy Traders"
  },
  description: "Enterprise-grade B2B and B2C procurement platform for industrial chemicals, hygiene systems, janitorial equipment, PPE, paper products, and institutional cleaning supplies.",
  keywords: [
    "industrial cleaning supplier",
    "commercial hygiene products",
    "janitorial equipment Ahmedabad",
    "food grade chemicals",
    "hospital cleaning chemicals",
    "hotel housekeeping supplier",
    "industrial chemicals Gujarat"
  ],
  openGraph: {
    title: "Bhavy Traders",
    description: "Commercial and industrial cleaning, hygiene, and safety solutions supplier for institutions, hospitals, hotels, industries, and distributors.",
    url: siteUrl,
    siteName: "Bhavy Traders",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "Bhavy Traders industrial cleaning and hygiene solutions"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Bhavy Traders",
    description: "Commercial and industrial cleaning, hygiene, and safety solutions supplier.",
    images: ["/og-image.svg"]
  },
  icons: {
    icon: [
      {
        url: "/favicon.svg",
        type: "image/svg+xml"
      }
    ],
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.svg"
  },
  alternates: {
    canonical: siteUrl
  }
};

function RootLayout({ children }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen bg-[var(--background)] font-sans text-[var(--foreground)] antialiased">
        <ToastProvider>
          <SiteHeader phone={company.phone} />
          <main className="relative mx-auto flex min-h-[calc(100vh-12rem)] w-full max-w-[100rem] flex-1 flex-col px-4 pb-16 sm:px-6 lg:px-8">
            {children}
          </main>
          <SiteFooter />
        </ToastProvider>
      </body>
    </html>
  );
}

export {
  RootLayout as default,
  metadata
};
