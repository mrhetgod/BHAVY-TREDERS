# SEO and Performance Strategy

## SEO Structure

- Human-readable route architecture for categories, products, blog, and legal pages.
- Per-page metadata with titles and descriptions.
- Dynamic sitemap generation.
- Robots configuration.
- Blog structure for long-tail procurement, hygiene, and industry content.

## Content Priorities

- Target commercial and industrial search intent, not generic low-intent ecommerce terms.
- Build landing pages for hospitals, hotels, industries, food service, and dealer onboarding.
- Publish comparison, SOP, and compliance-driven articles around hygiene categories.

## Performance Priorities

- Static pre-rendering for public pages and catalog routes.
- Minimal dependency surface on the public frontend.
- Motion confined to meaningful transitions and viewport entry animations.
- Componentized pages to keep route-level bundles manageable.

## Technical Follow-ups Recommended

- Add image optimization assets for real product photography and brand marks.
- Introduce API-backed catalog hydration when live data takes over from the initial seed.
- Add analytics, event instrumentation, and conversion tracking for RFQ and bulk order funnels.
