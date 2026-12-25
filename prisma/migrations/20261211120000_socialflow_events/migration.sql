-- One row per SocialFlow webhook event already handled. The id is SocialFlow's
-- event id, so a redelivered event is recognised instead of handled twice.
CREATE TABLE "SocialFlowEvent" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialFlowEvent_pkey" PRIMARY KEY ("id")
);
