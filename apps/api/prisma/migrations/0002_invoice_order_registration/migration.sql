-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PACKAGING_COMPLETE';

-- AlterTable
ALTER TABLE "User"
  ADD COLUMN "panNumber" TEXT,
  ADD COLUMN "addressLine1" TEXT,
  ADD COLUMN "addressLine2" TEXT,
  ADD COLUMN "city" TEXT,
  ADD COLUMN "state" TEXT,
  ADD COLUMN "postalCode" TEXT,
  ADD COLUMN "billingAddress" JSONB,
  ADD COLUMN "shippingAddress" JSONB;

-- AlterTable
ALTER TABLE "Order"
  ADD COLUMN "lineItems" JSONB,
  ADD COLUMN "billingAddress" JSONB;

-- AlterTable
ALTER TABLE "Invoice"
  ADD COLUMN "roundOff" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "financialYear" TEXT,
  ADD COLUMN "invoiceMonth" INTEGER,
  ADD COLUMN "invoiceYear" INTEGER,
  ADD COLUMN "orderDate" TIMESTAMP(3),
  ADD COLUMN "lineItems" JSONB,
  ADD COLUMN "sellerDetails" JSONB,
  ADD COLUMN "consigneeDetails" JSONB,
  ADD COLUMN "buyerDetails" JSONB,
  ADD COLUMN "dispatchDetails" JSONB,
  ADD COLUMN "bankDetails" JSONB,
  ADD COLUMN "gstBreakdown" JSONB,
  ADD COLUMN "amountInWords" TEXT,
  ADD COLUMN "taxAmountInWords" TEXT;
