-- AlterEnum
ALTER TYPE "TransactionType" ADD VALUE 'LUCKY_SPIN';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "activatedAt" TIMESTAMP(3),
ADD COLUMN     "spinCredits" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "withdrawalInfoUpdatedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "WithdrawalAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channel" "PaymentChannel" NOT NULL,
    "accountValue" TEXT NOT NULL,
    "accountName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WithdrawalAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpinPrize" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "color" TEXT NOT NULL DEFAULT '#2F5BEA',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpinPrize_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpinResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "prizeId" TEXT,
    "label" TEXT NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpinResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WithdrawalAccount_userId_idx" ON "WithdrawalAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WithdrawalAccount_userId_channel_key" ON "WithdrawalAccount"("userId", "channel");

-- CreateIndex
CREATE INDEX "SpinPrize_isActive_position_idx" ON "SpinPrize"("isActive", "position");

-- CreateIndex
CREATE INDEX "SpinResult_userId_createdAt_idx" ON "SpinResult"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "WithdrawalAccount" ADD CONSTRAINT "WithdrawalAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpinResult" ADD CONSTRAINT "SpinResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpinResult" ADD CONSTRAINT "SpinResult_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "SpinPrize"("id") ON DELETE SET NULL ON UPDATE CASCADE;
