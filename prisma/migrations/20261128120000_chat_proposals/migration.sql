-- R6: proposals made in the command center chat. A chat turn has no AgentTask,
-- so a proposal is stored here and stays inert until the founder accepts it;
-- acceptance creates the canonical ContentItem or Recommendation row.
CREATE TABLE "ChatProposal" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "dedupeKey" TEXT NOT NULL,
    "acceptedRef" TEXT,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatProposal_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ChatProposal_workspaceId_dedupeKey_key" ON "ChatProposal"("workspaceId", "dedupeKey");
CREATE INDEX "ChatProposal_workspaceId_status_idx" ON "ChatProposal"("workspaceId", "status");

ALTER TABLE "ChatProposal" ADD CONSTRAINT "ChatProposal_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
