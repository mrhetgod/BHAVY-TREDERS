# User Flow Mapping

## 1. Guest Inquiry Flow

1. Browse category or product pages.
2. Open product inquiry or RFQ form.
3. Submit lead with company, GST, quantity, and requirement details.
4. Backend creates `Lead` and assigns it to sales/admin if available.

## 2. Registered Customer Flow

1. Login through JWT auth.
2. Review products and quote history.
3. Create quotation or place order.
4. Download invoice PDF once order is converted and invoiced.

## 3. Permanent Customer Flow

1. Login as recurring account.
2. Use contract pricing and repeat-order workflows.
3. Submit scheduled or PO-backed order.
4. Track invoice center, due status, and repeat procurement cadence.

## 4. Dealer / Distributor Flow

1. Apply through distributor form or login through dealer portal.
2. Receive assigned territory / brand program.
3. Access dealer pricing, routed leads, and commercial workflows.
4. Submit channel orders or quote requests.

## 5. Sales Executive Flow

1. Receive assigned leads from contact, RFQ, bulk, or distributor intake.
2. Prepare quotations with line items and validity.
3. Follow up, convert quote to order, and coordinate delivery.

## 6. Admin / Super Admin Flow

1. Monitor dashboard metrics.
2. Manage catalog, users, operations, and order visibility.
3. Review invoices, quote volume, low stock signals, and lead pipeline.
4. Use audit logs for traceability and compliance review.
