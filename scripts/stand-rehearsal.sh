#!/usr/bin/env bash
# npm run stand:rehearse: the steps of the stand workflow's reset-and-seed,
# against the LOCAL stack instead of the stand:
#   stand:wipe -> db reset -> stand:seed -> stand:smoke
# with STAND_REHEARSAL=local and a fresh random stand password that is never
# printed. The smoke checks run when an app in stand mode answers on
# http://localhost:3000 (NEXT_PUBLIC_STAND_MODE=demo npm run build && npm run start).
# Ends with npm run demo:reset, so the local demo password works again.
set -euo pipefail
cd "$(dirname "$0")/.."

status_env=$(npx supabase status -o env 2>/dev/null)
api_url=$(printf '%s\n' "$status_env" | sed -n 's/^API_URL="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p')
service_key=$(printf '%s\n' "$status_env" | sed -n 's/^SERVICE_ROLE_KEY="\{0,1\}\([^"]*\)"\{0,1\}$/\1/p')
node -e 'require("./scripts/lib/local-only.cjs").exitUnlessLocal(process.argv[1])' "$api_url"

export STAND_REHEARSAL=local
export STAND_SUPABASE_URL="$api_url"
export STAND_SERVICE_ROLE_KEY="$service_key"
export STAND_PROJECT_REF=rehearsalrehearsal00
export STAND_CONFIRM="$STAND_PROJECT_REF"
STAND_DEMO_PASSWORD="rehearsal-$(node -e 'process.stdout.write(require("crypto").randomBytes(12).toString("hex"))')"
export STAND_DEMO_PASSWORD

echo "1/4 stand:wipe"
npm run --silent stand:wipe
echo "2/4 db reset (the local stand-in for supabase db reset --remote)"
npm run --silent db:reset >/dev/null
echo "3/4 stand:seed"
npm run --silent stand:seed
if curl -sf -o /dev/null --max-time 5 http://localhost:3000/robots.txt; then
  echo "4/4 stand:smoke against http://localhost:3000"
  STAND_APP_URL=http://localhost:3000 npm run --silent stand:smoke
else
  echo "4/4 stand:smoke skipped: no app in stand mode on http://localhost:3000"
fi
echo "Restoring the local demo data (npm run demo:reset)"
npm run --silent demo:reset >/dev/null
echo "Rehearsal passed."
