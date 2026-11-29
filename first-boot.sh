#!/bin/sh
# first-boot.sh — Run after `docker compose up -d` on a fresh volume to:
#   1. Wait for Nextcloud to finish its first-boot install
#   2. Install and enable Nextcloud Talk (spreed)
#   3. Enable the talk_browser app
#
# Only needed once per `docker compose down -v` cycle.
# Usage: ./first-boot.sh
#
# The stack is found through `docker compose`, so COMPOSE_PROJECT_NAME selects
# which one (default: the project of this directory). NC_PORT only changes the
# URL printed at the end; use the same value you gave `docker compose up`.

set -e

cd "$(dirname "$0")"

OCC="docker compose exec -T -u 33 nextcloud php /var/www/html/occ"

echo "Waiting for Nextcloud to finish installing..."
# Ask the web server, not occ: Apache starts only after the entrypoint hooks
# have run, and the post-installation hook rewrites apps_paths. Installing
# Talk before that would put it in a folder the hook then drops.
for i in $(seq 1 30); do
  STATUS=$(docker compose exec -T nextcloud curl -fsS http://localhost/status.php 2>/dev/null \
    | python3 -c "import sys,json; print(json.load(sys.stdin).get('installed','?'))" 2>/dev/null \
    || echo "not_ready")
  printf "  [%d/30] installed=%s\n" "$i" "$STATUS"
  [ "$STATUS" = "True" ] && break
  sleep 10
done

if [ "$STATUS" != "True" ]; then
  echo "Nextcloud did not install in time. Check: docker compose logs nextcloud"
  exit 1
fi

echo ""
echo "Installing Nextcloud Talk (spreed)..."
$OCC app:install spreed 2>/dev/null || $OCC app:enable spreed 2>/dev/null || true
if ! $OCC app:list --output=json 2>/dev/null \
  | python3 -c "import sys,json; sys.exit(0 if 'spreed' in json.load(sys.stdin)['enabled'] else 1)"; then
  echo "Talk (spreed) is not enabled. Check: docker compose logs nextcloud"
  exit 1
fi

echo ""
echo "Enabling talk_browser..."
$OCC app:enable talk_browser

echo ""
echo "All done! Open http://localhost:${NC_PORT:-8080} and log in as admin/admin."
echo "Navigate to the Talk Browser icon in the top nav."
