-- Plans v2: replace dailyProfitPercent with flat dailyProfit; add totalPurchaseLimit + perUserLimit

-- Step 1: add new flat profit column (nullable for now so we can populate it)
ALTER TABLE "InvestmentPlan" ADD COLUMN "dailyProfit" DECIMAL(18,2);

-- Step 2: populate from existing percentage data
-- dailyProfit = ROUND(price * dailyProfitPercent / 100, 2)
UPDATE "InvestmentPlan"
SET "dailyProfit" = ROUND(("price" * "dailyProfitPercent" / 100), 2);

-- Step 3: make NOT NULL now that all rows have a value
ALTER TABLE "InvestmentPlan" ALTER COLUMN "dailyProfit" SET NOT NULL;

-- Step 4: add optional limit columns
ALTER TABLE "InvestmentPlan" ADD COLUMN "totalPurchaseLimit" INTEGER;
ALTER TABLE "InvestmentPlan" ADD COLUMN "perUserLimit" INTEGER;

-- Step 5: drop the old percentage column
ALTER TABLE "InvestmentPlan" DROP COLUMN "dailyProfitPercent";
