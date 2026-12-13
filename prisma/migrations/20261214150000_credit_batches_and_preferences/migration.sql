-- US-061: credits come in batches with their own expiry, used soonest-expiry first.
CREATE TABLE "CreditBatch" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "amount" INTEGER NOT NULL,
    "remaining" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditBatch_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CreditBatch_workspaceId_remaining_idx" ON "CreditBatch"("workspaceId", "remaining");
CREATE INDEX "CreditBatch_expiresAt_idx" ON "CreditBatch"("expiresAt");
ALTER TABLE "CreditBatch" ADD CONSTRAINT "CreditBatch_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Which batches a reservation took its credits from, so unused ones go back where they came from.
ALTER TABLE "CreditEntry" ADD COLUMN "draws" TEXT;

-- Everything already granted was promised without an expiry date, and keeps none.
INSERT INTO "CreditBatch" ("id", "workspaceId", "note", "amount", "remaining")
SELECT 'opening-' || "workspaceId", "workspaceId", 'Credits granted earlier', "available", "available"
FROM "CreditAccount" WHERE "available" > 0;

-- US-039: posts per week, formats and audience focus, as JSON.
ALTER TABLE "ProductProfile" ADD COLUMN "distribution" TEXT NOT NULL DEFAULT '{}';
