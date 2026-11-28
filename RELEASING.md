# Releasing Talk Browser

How to cut a release and install it on a Nextcloud server. Releases are
published as a zip attached to a GitHub release; the app is not on the
Nextcloud App Store.

Commands below run from the repository root unless a step says otherwise.

## 1. Bump the version

Set the new version `X.Y.Z` in **both** files:

- `talk_browser/appinfo/info.xml`: `<version>X.Y.Z</version>`. Nextcloud installs
  this version.
- `talk_browser/package.json`: `"version": "X.Y.Z"`. The archive is named after
  this version.

Check that they agree, then commit:

```bash
make -C talk_browser check-version
git commit -m "chore: release X.Y.Z" -- talk_browser/appinfo/info.xml talk_browser/package.json
```

Also check `<nextcloud min-version max-version>` in `info.xml` against the
Nextcloud versions you support. A Nextcloud major upgrade past `max-version`
disables the app.

## 2. Build the archive

```bash
cd talk_browser
npm ci
make release
```

`make release` runs `check-version` first and stops if the two versions
differ. It then builds the frontend and writes `talk_browser-X.Y.Z.zip` next to
the `talk_browser/` folder, at the repository root (zip files are git-ignored).

Check the archive:

```bash
unzip -l ../talk_browser-X.Y.Z.zip | head
unzip -p ../talk_browser-X.Y.Z.zip talk_browser/appinfo/info.xml | grep '<version>'
```

The archive holds one top-level `talk_browser/` folder, and the version inside
must be `X.Y.Z`.

## 3. Tag and publish

Tags are `vX.Y.Z`, on the release commit. Push the commit to `main` first.

```bash
git tag -a vX.Y.Z -m "Talk Browser X.Y.Z"
git push origin vX.Y.Z
gh release create vX.Y.Z talk_browser-X.Y.Z.zip \
  --title "Talk Browser vX.Y.Z" \
  --notes "<what changed since the previous release>"
```

## 4. Install on a Nextcloud server

Run `occ` as the web server user, from the Nextcloud folder. Examples below use
`www-data`; use your server's user.

1. **Back up.** Back up the Nextcloud database and data, or snapshot the
   server, before changing apps.
2. **Find the apps folder.** It must be a writable entry of `apps_paths`:

   ```bash
   sudo -u www-data php occ config:system:get apps_paths
   ```

3. **Replace the app folder.** Move the current `talk_browser` folder out of the
   apps folder, keeping it for rollback. Then extract the zip into the apps
   folder and give the files to the web server user:

   ```bash
   unzip talk_browser-X.Y.Z.zip -d <apps folder>
   chown -R www-data:www-data <apps folder>/talk_browser
   ```

4. **Upgrade or enable.**
   - Upgrading an installed app: `sudo -u www-data php occ upgrade`.
   - First install: `sudo -u www-data php occ app:enable talk_browser`.
5. **Verify.** `sudo -u www-data php occ app:list | grep talk_browser` shows
   `X.Y.Z`. Open the app from the Nextcloud app menu.

### Rollback

Put the previous `talk_browser` folder back in place of the new one and run
`occ upgrade` again. The app has no database migrations today. If a release
adds some, restore the database backup as well.
