<p align="center">
  <img src=".github/readme-logo.svg" alt="Talk Browser logo" width="96" height="96">
</p>

<h1 align="center">Talk Browser</h1>

<p align="center">
  A Nextcloud app to browse everything shared in a Talk conversation, grouped by type.
</p>

<p align="center">
  <a href="https://github.com/codecicada/talk-browser/actions/workflows/ci.yml"><img src="https://github.com/codecicada/talk-browser/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://apps.nextcloud.com/apps/talk_browser"><img src="https://img.shields.io/badge/App%20Store-talk__browser-0082c9?logo=nextcloud&logoColor=white" alt="Nextcloud App Store"></a>
  <img src="https://img.shields.io/badge/Nextcloud-29%E2%80%9335-0082c9?logo=nextcloud&logoColor=white" alt="Nextcloud 29–35">
  <img src="https://img.shields.io/badge/PHP-%E2%89%A5%208.1-777bb4?logo=php&logoColor=white" alt="PHP ≥ 8.1">
</p>

---

## Features

- **Tabs per content type:** Overview · Images & Video · Files · Audio · Voice notes · Links · Locations · Other
- **Search and sort** in every tab (by date, name, size, or for links, how often they were shared)
- **Link previews:** title, description and image for shared URLs, fetched through a server-side proxy with SSRF protection and a 7-day cache
- **Open any item** directly, or for links, jump to the message in Talk that shared it
- **Shareable URLs:** `/apps/talk_browser/{token}/{tab}` opens a conversation on a given tab, and the browser back/forward buttons work
- **Note to Self by default:** opens on your Note to Self conversation; group conversations can be shown or hidden in the settings
- **Translations:** English and French

## Requirements

- Nextcloud 29 to 35
- PHP 8.1 or newer
- [Nextcloud Talk](https://apps.nextcloud.com/apps/spreed) (`spreed`) installed and enabled

## Installation

### From the App Store

Talk Browser is on the [Nextcloud App Store](https://apps.nextcloud.com/apps/talk_browser).

1. As an admin, open **Apps** in Nextcloud and search for **Talk Browser** (category *Social & communication*), then click **Download and enable**. Or run: `php occ app:install talk_browser`.
2. Open **Talk Browser** from the top navigation bar.

Nextcloud then offers updates on the Apps page like any other app.

### Manual install

Each release is also published on the [GitHub releases page](https://github.com/codecicada/talk-browser/releases), as `talk_browser-X.Y.Z.zip` and `talk_browser-X.Y.Z.tar.gz`.

1. Download `talk_browser-X.Y.Z.zip` from the latest release.
2. Extract it into your Nextcloud `custom_apps/` folder, so the app lives at `custom_apps/talk_browser/`.
3. Enable it: `php occ app:enable talk_browser` (or from the Apps page).
4. Open **Talk Browser** from the top navigation bar.

[RELEASING.md](RELEASING.md) covers building a release, upgrading and rolling back.

---

## Development

### Requirements

- Docker and Docker Compose
- Node.js ≥ 24 and npm ≥ 11 on the host, for frontend builds
- Composer, only to run the PHP tests

### 1. Start Nextcloud

```bash
docker compose up -d
```

Nextcloud is available at **http://localhost:8080** after about 60 s (the first boot runs the installer).

Local dev credentials: `admin` / `admin`

### 2. First-boot setup (once after each `docker compose down -v`)

```bash
./first-boot.sh
```

The script waits for Nextcloud to finish installing, then installs Talk (`spreed`) and enables the `talk_browser` app.

> **Important:** `spreed` must be installed **before** `talk_browser` is enabled, or the Talk API is not available. `first-boot.sh` does them in the right order.

### 3. Build the frontend

```bash
cd talk_browser
npm install
npm run watch   # or: npm run build for a one-shot production build
```

Webpack rebuilds `js/` on every save in `src/`. After a build, copy the output into the running container:

```bash
./sync-app.sh
```

Then hard-refresh the browser (Ctrl+Shift+R).

### 4. Open the app

Go to **http://localhost:8080/apps/talk_browser**. The app also appears in the Nextcloud top navigation bar.

### Syncing changes

The app is served from a Docker **named volume**, not a bind mount. Changes to PHP files, templates or `info.xml` on the host do **not** reach the container on their own. Run:

```bash
./sync-app.sh
```

It copies `appinfo/`, `lib/`, `templates/`, `img/`, `js/`, `css/` and `l10n/` into the container, then runs `occ maintenance:repair` so `info.xml` changes are picked up.

### Tests and lint

```bash
cd talk_browser
npm run lint          # ESLint on src/
npm test              # Vitest (tests/js/)
composer install
vendor/bin/phpunit    # PHPUnit (tests/php/)
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, build, the JS tests and the PHP tests on every push and pull request to `main`.

### End-to-end smoke tests

Playwright tests in `talk_browser/tests/e2e/` run against the dev stack: they open the app, switch tabs, follow a deep link, use Back and Forward, open "Go to message", and check the error boundary. They have their own `package.json`. With the stack up and `./first-boot.sh` done:

```bash
cd talk_browser/tests/e2e
npm ci
npx playwright install chromium
npm run seed          # creates the "E2E fixture" conversation (re-run replaces it)
npx playwright test
```

The seed deletes every conversation named "E2E fixture" and disables the `firstrunwizard` app on the stack it targets. `BASE_URL` (default `http://localhost:8080`) points the seed and the tests at another stack. [`.github/workflows/e2e.yml`](.github/workflows/e2e.yml) runs them nightly and on demand, not on pull requests.

### Running a second stack

Container names and the host port are project-scoped, so another worktree can run its own stack next to the default one:

```bash
export COMPOSE_PROJECT_NAME=tb-other NC_PORT=18080
docker compose up -d
./first-boot.sh                         # also uses COMPOSE_PROJECT_NAME
docker compose down -v                  # removes only this project
```

`first-boot.sh`, `sync-app.sh` and the `make l10n-*` targets all go through `docker compose`, so they act on the project `COMPOSE_PROJECT_NAME` selects.

### Testing another Nextcloud version

`NC_VERSION` (default `31`) picks the `nextcloud` image tag. Use a separate project, because a Nextcloud volume cannot move back to an older major:

```bash
export COMPOSE_PROJECT_NAME=tb-nc35 NC_PORT=18135 NC_VERSION=35
docker compose up -d
./first-boot.sh
```

Raise `max-version` in `appinfo/info.xml` before testing a major above it, or Nextcloud refuses to enable the app.

### Translations

Strings are extracted with Nextcloud's `translationtool.phar`:

```bash
cd talk_browser
make l10n-extract   # update translationfiles/templates/talk_browser.pot
make l10n-compile   # compile translationfiles/<lang>/*.po into l10n/<lang>.json and .js
```

Labels defined in `src/constants.js` must also be listed in `src/l10n-strings.js` so the extraction tool finds them.

### Useful commands

| Task | Command |
|------|---------|
| Start containers | `docker compose up -d` |
| First-boot setup | `./first-boot.sh` |
| Sync changes | `./sync-app.sh` |
| Stop containers | `docker compose down` |
| Destroy volumes (full reset) | `docker compose down -v` |
| Run occ | `docker compose exec -u 33 nextcloud php /var/www/html/occ <cmd>` |
| View Nextcloud logs | `docker compose exec -u 33 nextcloud php /var/www/html/occ log:tail` |
| Watch frontend | `cd talk_browser && npm run watch` |
| Production JS build | `cd talk_browser && npm run build` |
| Lint frontend | `cd talk_browser && npm run lint` |
| JS tests | `cd talk_browser && npm test` |
| Check versions agree | `make -C talk_browser check-version` |
| Build release zip | `cd talk_browser && make release` |

---

## Project structure

```
talk-browser/                           # repository root
├── .github/workflows/ci.yml            # lint, build, JS and PHP tests
├── .github/workflows/e2e.yml           # nightly Playwright smoke tests
├── docker-compose.yml                  # Nextcloud (NC_VERSION, default 31) + MariaDB + fix-perms init container
├── docker/
│   ├── apache/apps-dev.conf            # Apache alias for /apps-dev static asset serving
│   ├── config.php                      # reference dev config (debug, log level)
│   └── hooks/
│       ├── pre-installation/           # no-op, kept as a placeholder
│       ├── post-installation/          # runs once on first boot (occ config + apps.config.php)
│       └── before-starting/            # runs on every start (re-applies apps.config.php)
├── first-boot.sh                       # one-off setup: install Talk + enable app
├── sync-app.sh                         # copy host source into container named volume
├── RELEASING.md                        # release, install, upgrade and rollback
├── openspec/                           # specifications and change history
└── talk_browser/                       # the Nextcloud app
    ├── appinfo/
    │   ├── info.xml                    # app manifest
    │   └── routes.php                  # SPA routes + /api/og-image and /api/og-meta
    ├── lib/
    │   ├── AppInfo/Application.php     # app bootstrapper
    │   ├── Controller/
    │   │   ├── PageController.php      # serves the SPA shell
    │   │   ├── OgImageController.php   # proxies and caches link preview images
    │   │   └── OgMetaController.php    # proxies and caches link titles and descriptions
    │   └── Service/UrlValidator.php    # SSRF guard for the proxies
    ├── templates/main.php              # PHP shell: loads compiled JS
    ├── img/
    │   ├── app.svg                     # navigation icon (white, for dark headers)
    │   └── app-dark.svg                # navigation icon (black, for light backgrounds)
    ├── src/
    │   ├── main.js                     # Vue 2.7 entry point
    │   ├── App.vue                     # root component and state orchestration
    │   ├── constants.js                # tab definitions, sort options, conversation types
    │   ├── l10n-strings.js             # explicit t() calls for extraction
    │   ├── api/talk.js                 # Talk OCS REST API helpers
    │   ├── utils/                      # url.js, sort.js, concurrency.js
    │   ├── composables/
    │   │   ├── useConversations.js     # load conversations, default to Note to Self
    │   │   ├── useSharedItems.js       # paginated shared items + link extraction
    │   │   └── useListBehavior.js      # shared search and sort logic for lists
    │   └── components/
    │       ├── ConversationPicker.vue  # sidebar conversation list
    │       ├── ContentTabs.vue         # tab bar, per-tab search and sort
    │       ├── OverviewPanel.vue       # grouped summary of all content types
    │       ├── MediaGallery.vue        # image/video thumbnail grid
    │       ├── FileList.vue            # file list with mime icons and sizes
    │       ├── AudioList.vue           # HTML5 audio player per item (audio + voice)
    │       ├── LinkList.vue            # URLs from message history, with previews
    │       ├── GenericList.vue         # locations, Deck cards, other rich objects
    │       ├── SettingsPanel.vue       # view options and about
    │       └── ErrorBoundary.vue       # catches render errors in the main view
    ├── l10n/                           # compiled translations
    ├── translationfiles/               # .pot template and .po sources
    ├── tests/                          # js/ (Vitest), php/ (PHPUnit), e2e/ (Playwright)
    ├── scripts/check-version.js        # info.xml and package.json must agree
    ├── Makefile                        # build, release, l10n targets
    ├── package.json
    ├── composer.json
    ├── webpack.config.js               # @nextcloud/webpack-vue-config base
    └── .eslintrc.js
```

---

## How it works

Talk content is read **client-side** through the Talk OCS REST API. The Vue app runs inside an authenticated Nextcloud session, so `@nextcloud/axios` adds the CSRF token on its own; no separate authentication is needed.

| Content type | API source |
|---|---|
| Overview | `GET /ocs/…/chat/{token}/share/overview` |
| Images & Video | `GET /ocs/…/chat/{token}/share?objectType=media` |
| Files | `GET /ocs/…/chat/{token}/share?objectType=file` |
| Audio | `GET /ocs/…/chat/{token}/share?objectType=audio` |
| Voice notes | `GET /ocs/…/chat/{token}/share?objectType=voice` |
| Locations | `GET /ocs/…/chat/{token}/share?objectType=location` |
| Other | `GET /ocs/…/chat/{token}/share?objectType=other` |
| **Links** | Message history scan + client-side URL regex |

Pagination uses the `X-Chat-Last-Given` response header as a cursor.

Link previews are the one server-side part. Nextcloud's Content Security Policy only allows images from the same origin, so the app fetches OpenGraph data on the server: `/api/og-image` returns the preview image and `/api/og-meta` returns the title and description as JSON. Both validate the target URL against private and reserved addresses before fetching, and cache results in app data for 7 days.

---

## Architecture notes

### Named volume for `/apps-dev`

The Nextcloud Docker image fills `/var/www/html` with `rsync` on first boot. A bind mount inside that path makes rsync fail, so the app is mounted outside it, at `/apps-dev`.

Nextcloud requires the writable apps path to be owned by `www-data` (uid 33). A bind mount from the host is always owned by `root:root` inside the container. To fix this, a one-shot `fix-perms` init container runs `chown 33:33 /apps-dev` before Nextcloud starts, writing to a **named volume** shared with the `nextcloud` service.

The trade-off: host file changes are not visible inside the container until you run `./sync-app.sh`.

### Apache alias for static assets

The app lives at `/apps-dev/`, outside Apache's DocumentRoot (`/var/www/html`). A static config file (`docker/apache/apps-dev.conf`) is bind-mounted into `/etc/apache2/conf-enabled/`, so Apache serves JS and CSS from that path on every restart without a hook script needing root.

### `apps.config.php` override

Nextcloud ships a bundled `apps.config.php` that hardcodes `apps_paths` to `[apps, custom_apps]`. This file loads **after** `config.php` and wins for array keys. The `before-starting` Docker hook overwrites it on every container start to add `/apps-dev` as a writable apps path.

---

## License

See [LICENSE](LICENSE).
