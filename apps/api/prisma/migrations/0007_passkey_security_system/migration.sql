-- Adds the customer security passkey system without deleting or rewriting existing users.
-- The raw passkey is never stored; only "passkeyHash" is persisted.
CREATE TYPE "PasskeyResetStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- User-level security metadata used by login, password recovery, and cooldown checks.
ALTER TABLE "User"
  ADD COLUMN "passkeyHash" TEXT,
  ADD COLUMN "passkeyCreatedAt" TIMESTAMP(3),
  ADD COLUMN "passkeyLastRotatedAt" TIMESTAMP(3),
  ADD COLUMN "passkeyMustRotate" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "loginLockedUntil" TIMESTAMP(3),
  ADD COLUMN "failedRecoveryAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "recoveryLockedUntil" TIMESTAMP(3),
  ADD COLUMN "lastLoginAt" TIMESTAMP(3),
  ADD COLUMN "lastPasswordChangedAt" TIMESTAMP(3),
  ADD COLUMN "accountStatus" TEXT NOT NULL DEFAULT 'ACTIVE';

-- SecurityLog records auth-sensitive events. It intentionally stores no passwords,
-- plaintext passkeys, OTP values, or token values.
CREATE TABLE "SecurityLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "eventType" TEXT NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "success" BOOLEAN NOT NULL DEFAULT false,
  "message" TEXT NOT NULL,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "SecurityLog_pkey" PRIMARY KEY ("id")
);

-- Customer lost-passkey workflow. Admin approval generates a new one-time passkey;
-- the old passkey hash is replaced and cannot be recovered.
CREATE TABLE "PasskeyResetRequest" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "mobile" TEXT NOT NULL,
  "status" "PasskeyResetStatus" NOT NULL DEFAULT 'PENDING',
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  "reviewedByAdminId" TEXT,
  "notes" TEXT,
  "requesterIpAddress" TEXT,
  "requesterUserAgent" TEXT,

  CONSTRAINT "PasskeyResetRequest_pkey" PRIMARY KEY ("id")
);

-- Operational indexes for auth lookup, cooldown cleanup, security review,
-- and admin passkey reset queues.
CREATE INDEX "User_phone_idx" ON "User"("phone");
CREATE INDEX "User_loginLockedUntil_idx" ON "User"("loginLockedUntil");
CREATE INDEX "User_recoveryLockedUntil_idx" ON "User"("recoveryLockedUntil");
CREATE INDEX "SecurityLog_userId_createdAt_idx" ON "SecurityLog"("userId", "createdAt");
CREATE INDEX "SecurityLog_eventType_createdAt_idx" ON "SecurityLog"("eventType", "createdAt");
CREATE INDEX "SecurityLog_success_createdAt_idx" ON "SecurityLog"("success", "createdAt");
CREATE INDEX "PasskeyResetRequest_status_requestedAt_idx" ON "PasskeyResetRequest"("status", "requestedAt");
CREATE INDEX "PasskeyResetRequest_userId_requestedAt_idx" ON "PasskeyResetRequest"("userId", "requestedAt");

ALTER TABLE "SecurityLog"
  ADD CONSTRAINT "SecurityLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "PasskeyResetRequest"
  ADD CONSTRAINT "PasskeyResetRequest_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PasskeyResetRequest"
  ADD CONSTRAINT "PasskeyResetRequest_reviewedByAdminId_fkey"
  FOREIGN KEY ("reviewedByAdminId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
