-- Communication, verified-account, saved-address and durable notification support.
ALTER TYPE "LeadType" ADD VALUE IF NOT EXISTS 'SUPPORT';

CREATE TYPE "AddressType" AS ENUM ('BILLING', 'SHIPPING', 'BOTH');
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'WHATSAPP');
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'MANUAL_REQUIRED');
CREATE TYPE "NotificationEventType" AS ENUM ('CONTACT', 'SUPPORT', 'RFQ', 'BULK_ORDER', 'ORDER', 'NOTIFY_ME', 'RESTOCK', 'OTP');

ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
UPDATE "User" SET "emailVerifiedAt" = "createdAt" WHERE "isActive" = true AND "emailVerifiedAt" IS NULL;

CREATE TABLE "Address" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "contactName" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "companyName" TEXT,
  "gstNumber" TEXT,
  "addressLine1" TEXT NOT NULL,
  "addressLine2" TEXT,
  "landmark" TEXT,
  "city" TEXT NOT NULL,
  "state" TEXT NOT NULL,
  "postalCode" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'India',
  "type" "AddressType" NOT NULL DEFAULT 'BOTH',
  "isDefaultBilling" BOOLEAN NOT NULL DEFAULT false,
  "isDefaultShipping" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Address_userId_idx" ON "Address"("userId");
ALTER TABLE "Address" ADD CONSTRAINT "Address_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve usable legacy checkout addresses without replacing or deleting user data.
INSERT INTO "Address" (
  "id", "userId", "label", "contactName", "phone", "companyName", "gstNumber",
  "addressLine1", "addressLine2", "city", "state", "postalCode", "country",
  "type", "isDefaultBilling", "isDefaultShipping", "createdAt", "updatedAt"
)
SELECT
  'legacy-default-' || "id", "id", 'Default', "fullName", "phone", "companyName", "gstNumber",
  "addressLine1", "addressLine2", "city", "state", "postalCode", 'India',
  'BOTH'::"AddressType", true, true, "createdAt", CURRENT_TIMESTAMP
FROM "User"
WHERE "phone" IS NOT NULL
  AND "addressLine1" IS NOT NULL
  AND "city" IS NOT NULL
  AND "state" IS NOT NULL
  AND "postalCode" IS NOT NULL;

ALTER TABLE "NotifyRequest" ADD COLUMN "contactKey" TEXT;
CREATE UNIQUE INDEX "NotifyRequest_productId_contactKey_key" ON "NotifyRequest"("productId", "contactKey");

ALTER TABLE "Lead"
  ADD COLUMN "subject" TEXT,
  ADD COLUMN "sourcePage" TEXT,
  ADD COLUMN "userId" TEXT,
  ADD COLUMN "addressSnapshot" JSONB,
  ADD COLUMN "billingAddressSnapshot" JSONB,
  ADD COLUMN "shippingAddressSnapshot" JSONB,
  ADD COLUMN "metadata" JSONB;
CREATE INDEX "Lead_userId_idx" ON "Lead"("userId");
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Quote" DROP CONSTRAINT IF EXISTS "Quote_createdById_fkey";
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Order"
  ADD COLUMN "billingAddressId" TEXT,
  ADD COLUMN "shippingAddressId" TEXT,
  ADD COLUMN "emailSnapshot" TEXT,
  ADD COLUMN "mobileSnapshot" TEXT,
  ADD COLUMN "stockRestoredAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD CONSTRAINT "Order_billingAddressId_fkey" FOREIGN KEY ("billingAddressId") REFERENCES "Address"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Order" ADD CONSTRAINT "Order_shippingAddressId_fkey" FOREIGN KEY ("shippingAddressId") REFERENCES "Address"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "EmailVerificationChallenge" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "registrationPayload" JSONB NOT NULL,
  "otpHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "resendCount" INTEGER NOT NULL DEFAULT 0,
  "resendAfter" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmailVerificationChallenge_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EmailVerificationChallenge_email_key" ON "EmailVerificationChallenge"("email");
CREATE INDEX "EmailVerificationChallenge_expiresAt_idx" ON "EmailVerificationChallenge"("expiresAt");

CREATE TABLE "NotificationLog" (
  "id" TEXT NOT NULL,
  "eventType" "NotificationEventType" NOT NULL,
  "entityType" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "userId" TEXT,
  "channel" "NotificationChannel" NOT NULL,
  "recipient" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "errorMessage" TEXT,
  "providerMessageId" TEXT,
  "manualActionUrl" TEXT,
  "attemptedAt" TIMESTAMP(3),
  "sentAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "NotificationLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "NotificationLog_entityType_entityId_idx" ON "NotificationLog"("entityType", "entityId");
CREATE INDEX "NotificationLog_status_createdAt_idx" ON "NotificationLog"("status", "createdAt");
CREATE INDEX "NotificationLog_eventType_createdAt_idx" ON "NotificationLog"("eventType", "createdAt");

CREATE TABLE "DocumentSequence" (
  "key" TEXT NOT NULL,
  "value" INTEGER NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DocumentSequence_pkey" PRIMARY KEY ("key")
);
