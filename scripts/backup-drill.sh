#!/usr/bin/env sh
# Prove that a backup can be restored (US-068).
#
#   npm run db:drill
#
# Starts two throwaway Postgres stacks, writes a workspace and a campaign into
# the first, backs it up with scripts/backup.sh, restores the dump into the
# second with scripts/restore.sh, and compares every table. Your own stack and
# its volumes are never touched: both drill stacks have their own project name,
# and both are removed at the end.
set -eu

cd "$(dirname "$0")/.."
WORK="$(mktemp -d)"
SOURCE=banyan-drill-source
TARGET=banyan-drill-target
# Compose checks every required setting, even for Postgres alone. These are only used by the drill.
export POSTGRES_USER=banyan POSTGRES_DB=banyan POSTGRES_PASSWORD=drill APP_SECRET=drill WORKER_SECRET=drill

remove() { docker compose -p "$1" down --volumes > /dev/null 2>&1 || true; }
cleanup() { remove "$SOURCE"; remove "$TARGET"; rm -rf "$WORK"; }
trap cleanup EXIT
remove "$SOURCE"; remove "$TARGET"

sql() { COMPOSE_PROJECT_NAME="$1" docker compose exec -T postgres psql -U banyan -d banyan -v ON_ERROR_STOP=1 -qAt; }
# One line per table: its name, row count and a checksum of its rows.
fingerprint() {
  sql "$1" <<'SQL'
SELECT format('SELECT %L, count(*), md5(coalesce(string_agg(t::text, E''\n'' ORDER BY t::text), '''')) FROM %I t;', tablename, tablename)
FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename \gexec
SQL
}

docker compose -p "$SOURCE" up -d --wait postgres
docker compose -p "$TARGET" up -d --wait postgres

for m in prisma/migrations/*/migration.sql; do sql "$SOURCE" < "$m" > /dev/null; done
sql "$SOURCE" <<'SQL'
INSERT INTO "Organization" ("id","name","slug") VALUES ('org','Drill','drill');
INSERT INTO "Workspace" ("id","organizationId","name","slug") VALUES ('ws','org','Café Drill','drill');
INSERT INTO "Campaign" ("id","workspaceId","name","objective","targetAudience","keyMessage","cta","successMetric","updatedAt")
VALUES ('camp','ws','Launch — "v1"','o','t',E'two\nlines','c','signups', now());
SQL

COMPOSE_PROJECT_NAME="$SOURCE" sh scripts/backup.sh "$WORK"
COMPOSE_PROJECT_NAME="$TARGET" sh scripts/restore.sh "$(ls "$WORK"/banyan-*.dump)" --yes

fingerprint "$SOURCE" > "$WORK/source.txt"
fingerprint "$TARGET" > "$WORK/target.txt"
grep -q '^Campaign|1|' "$WORK/target.txt" || { echo "FAIL: the campaign is not in the restored database" >&2; exit 1; }
diff "$WORK/source.txt" "$WORK/target.txt" || { echo "FAIL: the restored database differs from the original" >&2; exit 1; }
echo "PASS: $(wc -l < "$WORK/target.txt" | tr -d ' ') tables restored, all identical to the original"
