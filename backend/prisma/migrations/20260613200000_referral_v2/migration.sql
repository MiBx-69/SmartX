-- Referral System 2.0: add commission type (PERCENT / FIXED) to ReferralConfig

CREATE TYPE "CommissionType" AS ENUM ('PERCENT', 'FIXED');

ALTER TABLE "ReferralConfig"
  ADD COLUMN "commissionType"  "CommissionType" NOT NULL DEFAULT 'PERCENT',
  ADD COLUMN "commissionFixed" DECIMAL(18,2);
