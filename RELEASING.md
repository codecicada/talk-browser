# Releasing Talk Browser

How to cut a release and install it on a Nextcloud server. Each GitHub release
carries `talk_browser-X.Y.Z.zip` and `talk_browser-X.Y.Z.tar.gz`. The
[App Store publish workflow](.github/workflows/appstore-publish.yml) builds and
attaches both when the release is published, and uploads the tarball to the
[Nextcloud App Store](https://apps.nextcloud.com) once the
[one-time setup](#app-store-one-time-setup) is done.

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

## 2. Check the archives locally (optional)

The workflow builds the archives itself. To check them before tagging:

```bash
cd talk_browser
npm ci
make release
sh scripts/check-archives.sh X.Y.Z
```

`make release` runs `check-version` first and stops if the two versions
differ. It then builds the frontend, copies the runtime folders to
`build/talk_browser/` (`make stage`), and packs that folder into
`talk_browser-X.Y.Z.zip` and `talk_browser-X.Y.Z.tar.gz` next to the
`talk_browser/` folder (`make archives`). Archives and `build/` are
git-ignored. `check-archives.sh` checks that both hold one top-level
`talk_browser/` folder with `appinfo/info.xml`, list the same files, and that
the tarball is under the store's 20 MB limit. The `build` CI job runs the same
check, and validates `appinfo/info.xml` against the
[App Store schema](https://apps.nextcloud.com/schema/apps/info.xsd).

## 3. Tag and publish

Tags are `vX.Y.Z`, on the release commit. Push the commit to `main` first.

```bash
git tag -a vX.Y.Z -m "Talk Browser X.Y.Z"
git push origin vX.Y.Z
gh release create vX.Y.Z \
  --title "Talk Browser vX.Y.Z" \
  --notes "<what changed since the previous release>"
```

Publishing the release starts the **App Store publish** workflow. It:

1. fails if the tag is not `v` + the `<version>` in `info.xml`;
2. builds and stages the app;
3. code-signs the staged folder with `occ integrity:sign-app`, which writes
   `appinfo/signature.json`;
4. attaches `talk_browser-X.Y.Z.zip` and `talk_browser-X.Y.Z.tar.gz` to the
   release;
5. uploads the tarball to the App Store.

Without the `APP_PRIVATE_KEY` and `APPSTORE_TOKEN` secrets, it skips steps 3
and 5 and attaches unsigned archives. Follow the run:

```bash
gh run watch "$(gh run list --workflow appstore-publish.yml --limit 1 --json databaseId -q '.[0].databaseId')"
```

Once one store release is code-signed, every later one must be too: the
store refuses an unsigned update.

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

## App Store one-time setup

A maintainer does this once, on their own machine and accounts. The private
key and the store token must never be committed, pasted into an issue, or
shared.

1. **Account.** Sign in at <https://apps.nextcloud.com> (GitHub login works).
   Make the email on your GitHub profile public: the certificate request
   needs it.
2. **Key and certificate request.** The CN must be the app id:

   ```bash
   mkdir -p ~/.nextcloud/certificates && cd ~/.nextcloud/certificates
   openssl req -nodes -newkey rsa:4096 -keyout talk_browser.key -out talk_browser.csr -subj "/CN=talk_browser"
   chmod 600 talk_browser.key
   ```

   Back up `talk_browser.key` somewhere safe (a password manager). Losing it
   means revoking the certificate and starting again.
3. **Certificate pull request.** Fork
   [nextcloud/app-certificate-requests](https://github.com/nextcloud/app-certificate-requests),
   add `talk_browser/talk_browser.csr`, and open a pull request using the
   repository's pull request template, with a link to
   <https://github.com/codecicada/talk-browser>. Every commit needs a DCO
   sign-off that you add yourself (`git commit -s`), matching the commit
   author:

   ```bash
   gh repo fork nextcloud/app-certificate-requests --clone && cd app-certificate-requests
   git switch -c talk_browser
   mkdir talk_browser && cp ~/.nextcloud/certificates/talk_browser.csr talk_browser/
   git add talk_browser/talk_browser.csr
   git commit -s -m "Add talk_browser certificate request"
   git push -u origin talk_browser
   gh pr create --repo nextcloud/app-certificate-requests --web
   ```

   Nextcloud reviews it and commits the signed `talk_browser/talk_browser.crt`.
   The workflow downloads that public certificate by itself. Keep a copy:

   ```bash
   curl -fsSL -o ~/.nextcloud/certificates/talk_browser.crt \
     https://raw.githubusercontent.com/nextcloud/app-certificate-requests/master/talk_browser/talk_browser.crt
   ```

4. **Register the app.** Sign the app id:

   ```bash
   echo -n "talk_browser" | openssl dgst -sha512 -sign ~/.nextcloud/certificates/talk_browser.key | openssl base64
   ```

   Then open <https://apps.nextcloud.com/developer/apps/new> and paste the
   contents of `talk_browser.crt` and that signature.
5. **Secrets.** Copy the API token from <https://apps.nextcloud.com/account/token>,
   then store it and the key as repository secrets. `gh secret set` reads the
   value from standard input, so neither lands in shell history:

   ```bash
   gh secret set APPSTORE_TOKEN --repo codecicada/talk-browser
   gh secret set APP_PRIVATE_KEY --repo codecicada/talk-browser < ~/.nextcloud/certificates/talk_browser.key
   ```

The next published release goes to the store. Certificates expire: renew with
the same key through a new certificate request, then re-register.
