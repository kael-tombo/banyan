-- 1. The workspace's time zone is the only one now. The Workspace page used to save it on the
--    product profile, where the autopilot and the calendar disagreed about it. Keep a choice made there.
UPDATE "Workspace" w
SET "timeZone" = p."timezone"
FROM "ProductProfile" p, pg_timezone_names z
WHERE p."workspaceId" = w."id" AND z.name = p."timezone"
  AND w."timeZone" = 'UTC' AND p."timezone" <> 'UTC';

-- 2. Posts scheduled from the editor were marked scheduled without a publication, so nothing would
--    ever send them. Return them to approved, for the founder to schedule again: a missed time must
--    not go out by surprise.
UPDATE "ContentItem" c
SET "status" = 'approved', "scheduledFor" = NULL
WHERE c."status" = 'scheduled'
  AND NOT EXISTS (
    SELECT 1 FROM "Publication" p
    WHERE p."contentItemId" = c."id" AND p."status" IN ('scheduled', 'attempting')
  );
