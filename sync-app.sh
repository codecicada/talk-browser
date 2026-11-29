#!/bin/sh
# sync-app.sh — Copy host source files into the nextcloud service's
# named volume (/apps-dev/talk_browser).
#
# Run this after any PHP/template/config change to see it reflected in
# the running Nextcloud instance. Vue changes also require a `npm run build`
# first (output goes into talk_browser/js/).
#
# Usage: ./sync-app.sh
# COMPOSE_PROJECT_NAME selects the stack (default: the project of this directory).

set -e

cd "$(dirname "$0")"

APP_DIR="talk_browser"
SERVICE="nextcloud"
DEST="/apps-dev/talk_browser"

if [ -z "$(docker compose ps -q --status running "$SERVICE" 2>/dev/null)" ]; then
  echo "Error: service '$SERVICE' is not running. Start it with: docker compose up -d"
  exit 1
fi

echo "Syncing $APP_DIR → $SERVICE:$DEST ..."

# Sync all source directories (PHP, templates, config, compiled JS/CSS, l10n)
# Use "/dir/." notation to copy directory *contents* into the destination
for dir in appinfo lib templates img js css l10n; do
  if [ -d "$APP_DIR/$dir" ]; then
    docker compose cp "$APP_DIR/$dir/." "$SERVICE:$DEST/$dir/"
  fi
done

# Optionally clear Nextcloud's app info cache so info.xml changes are picked up
docker compose exec -T -u 33 "$SERVICE" php /var/www/html/occ maintenance:repair --quiet 2>/dev/null || true

echo "Done. Refresh your browser (Ctrl+Shift+R to bypass cache)."
