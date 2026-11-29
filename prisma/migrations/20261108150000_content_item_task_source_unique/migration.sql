-- One draft per agent task. The writer tool (banyan_propose_draft) and the handler's
-- fallback path both key content items by sourceRef 'task:<taskId>'; until now the
-- one-item-per-task rule relied on call timing. Postgres enforces it, so a replayed
-- (OpenCode recovery is at-least-once) or concurrent create cannot add a second item.
-- Strategy-derived drafts legitimately share 'strategy:<id>' across channels, so the
-- unique index covers task refs only.

-- Data-preserving dedupe: if a duplicate already exists, later rows keep their history
-- (revisions, publications) under a distinct ref instead of being deleted.
UPDATE "ContentItem" a
SET "sourceRef" = a."sourceRef" || ':dup:' || a."id"
FROM "ContentItem" b
WHERE a."sourceRef" LIKE 'task:%'
  AND b."sourceRef" = a."sourceRef"
  AND b."workspaceId" = a."workspaceId"
  AND (b."createdAt", b."id") < (a."createdAt", a."id");

CREATE UNIQUE INDEX "ContentItem_workspaceId_task_sourceRef_key"
  ON "ContentItem" ("workspaceId", "sourceRef")
  WHERE "sourceRef" LIKE 'task:%';
