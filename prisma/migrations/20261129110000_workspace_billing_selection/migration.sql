-- The billing selection: a recorded choice, not a charge.
-- Nullable and unconstrained at the database level on purpose: the values are
-- validated in src/lib/billing/plans.ts, and an absent value means the founder
-- has not chosen a plan.
ALTER TABLE "Workspace" ADD COLUMN "billingPlan" TEXT;
ALTER TABLE "Workspace" ADD COLUMN "billingInterval" TEXT;
ALTER TABLE "Workspace" ADD COLUMN "billingSelectedAt" TIMESTAMP(3);
