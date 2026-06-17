-- CreateEnum
CREATE TYPE "DailyProfitStatus" AS ENUM ('PENDING', 'CLAIMED', 'EXPIRED');

-- AlterTable
ALTER TABLE "DailyProfit" ADD COLUMN     "claimExpiresAt" TIMESTAMP(3),
ADD COLUMN     "claimedAt" TIMESTAMP(3),
ADD COLUMN     "status" "DailyProfitStatus" NOT NULL DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "feeAmount" DECIMAL(18,2),
ADD COLUMN     "netAmount" DECIMAL(18,2);

-- CreateIndex
CREATE INDEX "DailyProfit_status_idx" ON "DailyProfit"("status");
