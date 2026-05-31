# Communication and Profile System

## Implemented Features

Bhavy Traders now has database-backed foundations for verified customer registration, saved billing/shipping addresses, immutable order address snapshots, and owner communication tracking. Contact, support, RFQ, bulk-order, notify-me and successful normal-order submissions save their business record and notification outbox entries in the same transaction; Email and WhatsApp delivery is attempted afterward and cannot cancel a saved request or order.

## Request And Notification Flow

- `CONTACT`, `SUPPORT`, and `RFQ` leads are distinct request types saved through `/api/v1/public/leads`.
- Bulk-order requests remain independent of normal stock and are notified after saving.
- Notify-me records deduplicate by product and customer contact and are available to admin operations.
- Normal checkout is server-priced, server-stock-validated, COD-only at launch, and sends owner notifications only after order creation.
- Public registration, contact/support/RFQ, bulk-order, notify-me, and guest checkout support official Cloudflare Turnstile validation. When `PUBLIC_FORM_PROTECTION_REQUIRED=true`, missing or invalid tokens fail closed before records are written.
- Every owner-delivery attempt is stored in `NotificationLog` with `PENDING`, `SENT`, `FAILED`, or `MANUAL_REQUIRED` state.
- Pending or failed notification deliveries receive bounded scheduled retry attempts; administrators can also retry a log explicitly.
- Restock messages to notify-me subscribers use the same logged Email delivery path as other communication instead of an SMTP-only side channel.
- The admin leads view includes channel status, retry actions, and the manual WhatsApp action link when automatic WhatsApp is not configured.
- The protected admin customer directory searches customer identity, verification state, and recorded order/address counts without exposing edit shortcuts for sensitive identity fields.

Notifications include the available customer identity, company/GST, contact/address details, product or order context, message, timestamp, website URL, and admin-panel link. Authenticated request identity is resolved from the session; it is not accepted from submitted form data.

## Email Delivery

Production uses Brevo Transactional Email API over HTTPS:

```env
EMAIL_PROVIDER=brevo
BREVO_API_KEY=
EMAIL_FROM=
EMAIL_FROM_NAME=Bhavy Traders
ADMIN_NOTIFICATION_EMAIL=
NOTIFICATION_RETRY_INTERVAL_MS=300000
NOTIFICATION_MAX_ATTEMPTS=3
```

SMTP using `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` is retained for local or compatible hosting. Render free services block common SMTP ports, so do not depend on SMTP there.

## WhatsApp Delivery

Automatic WhatsApp notifications use only Meta WhatsApp Business Cloud API:

```env
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
ADMIN_WHATSAPP_NUMBER=919999999999
WHATSAPP_GRAPH_API_VERSION=v23.0
WHATSAPP_ADMIN_TEMPLATE_NAME=
```

If credentials are absent or delivery is rejected, the notification remains visible to admin and a `wa.me` action link is generated when an admin number exists. The customer is never told WhatsApp was sent unless the provider accepted it.

## Registration And Passkey

Registration is a one-step protected flow:

1. `/api/v1/auth/register` validates Turnstile, customer details, password strength, duplicate email/mobile, and billing/shipping addresses.
2. The API creates the customer and default addresses transactionally, sets the registration-accepted timestamp needed by login, creates a security log, starts the authenticated cookie session, and returns a one-time passkey.
3. The web app shows the passkey card immediately. The user must copy and confirm saving it before continuing to the account profile.

The raw passkey is never stored; only the passkey hash is stored. Existing active users are backfilled as verified by migration `0006_communication_profile_system`; complete legacy flat addresses are converted into a default saved address without deleting legacy data.

## Profile, Addresses, And Checkout

- The profile displays customer ID, identity/GST fields, email verification, joining date, account status, and order totals.
- Customers may edit mobile number and saved addresses. Identity, email, role and statistics are not directly editable.
- Addresses can be added, edited, selected as billing/shipping defaults, and deleted only when not a current default or tied to an active order.
- Logged-in checkout selects saved billing and shipping addresses, offers same-as-billing selection, and can add a new saved address inline; guest checkout requires manually entered valid address fields.
- Authenticated order identity and address selection are resolved from owned server records, not submitted profile overrides.
- Orders store snapshots so changing a saved address later does not rewrite past orders.

## Error And Feedback Handling

The web app has an accessible toast surface for success and recoverable errors, route/global unexpected-error fallbacks, existing 404 handling, explicit empty account/cart states, and a fail-closed API proxy. If the API is unreachable, production returns `503` and never writes fake local orders or inquiries.

## Required Setup

1. Apply Prisma migrations to the production Supabase PostgreSQL database.
2. Configure the environment values described in `.env.production.example`.
3. Add a verified email provider only if owner/restock email delivery is intentionally enabled; registration no longer requires OTP email delivery.
4. Configure a Meta Cloud API business number/template for automatic WhatsApp, or use pending/manual admin actions.
5. Create Cloudflare Turnstile keys, set the public site key in Netlify and secret key in Render, and keep `PUBLIC_FORM_PROTECTION_REQUIRED=true` for public launch.

## Test Checklist

- Register, confirm the passkey card appears immediately, save the passkey, and log in with email + mobile + password + passkey.
- Add/edit/default/delete addresses and update mobile number.
- Submit contact, support, RFQ, bulk-order and notify-me requests; confirm records and notification statuses in admin.
- Place COD normal order with saved addresses; verify order snapshots and inventory decrement.
- Cancel an order once; verify inventory is restored once only.
- Retry failed delivery logs after Email/WhatsApp credentials are configured.
- Enable Turnstile using Cloudflare test keys first; confirm missing/invalid tokens reject public registration/forms/guest checkout.

## Limitations

- Automated Email and WhatsApp delivery requires owner account credentials and provider approval.
- Online card/UPI gateway settlement is intentionally not enabled; launch checkout is COD-only.
- Support attachments are not accepted until a separately validated storage/upload policy is implemented.
- Legacy users whose stored address is incomplete cannot be automatically converted to a saved address and must add a complete address in Profile before using saved-address checkout.
