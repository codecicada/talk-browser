## 1. Dependencies & Project Setup

- [x] 1.1 Add `@nextcloud/l10n` as a direct dependency in `talk_browser/package.json`
- [x] 1.2 Run `npm install` to update `package-lock.json`
- [x] 1.3 Download `translationtool.phar` into `talk_browser/` (add to `.gitignore`)

## 2. String Registry for Dynamic Translations

- [x] 2.1 Create `talk_browser/src/l10n-strings.js` with explicit `t()` calls for all tab labels from `constants.js` (Overview, Images & Video, Files, Audio, Voice notes, Links, Locations, Other)
- [x] 2.2 Add explicit `t()` calls to `l10n-strings.js` for all sort option labels from `constants.js` (Newest first, Oldest first, Name A→Z, Name Z→A, Largest first, Smallest first, Most shared, Least shared)
- [x] 2.3 Add a cross-reference comment at the top of both `constants.js` and `l10n-strings.js` noting their relationship

## 3. Makefile & npm Script

- [x] 3.1 Create `talk_browser/Makefile` with `l10n-extract` target that runs `translationtool.phar` to extract strings into `translationfiles/templates/talk_browser.pot`
- [x] 3.2 Add `l10n-compile` target to the Makefile that compiles `.po` files from `translationfiles/<lang>/` into `l10n/<lang>.json` and `l10n/<lang>.js`
- [x] 3.3 Add `l10n:extract` npm script to `package.json` that invokes `make l10n-extract`

## 4. Initial String Extraction

- [x] 4.1 Create `talk_browser/translationfiles/templates/` directory
- [x] 4.2 Run `make l10n-extract` to generate the initial `.pot` file
- [x] 4.3 Verify the `.pot` contains all ~79 strings from Vue components plus the dynamic strings from `l10n-strings.js`

## 5. French Translation

- [x] 5.1 Create `talk_browser/translationfiles/fr/` directory
- [x] 5.2 Copy the `.pot` to `translationfiles/fr/talk_browser.po` and translate all `msgid` entries to French
- [x] 5.3 Verify every `msgstr` is filled (no empty translations)

## 6. Compilation & l10n Directory

- [x] 6.1 Create `talk_browser/l10n/` directory
- [x] 6.2 Run `make l10n-compile` to generate `l10n/fr.json` and `l10n/fr.js`
- [x] 6.3 Verify `fr.json` contains all translated strings in the Nextcloud JSON format

## 7. End-to-End Verification

- [x] 7.1 Build the app (`npm run build`), deploy (`./sync-app.sh`), switch Nextcloud user locale to French, and verify French strings appear in the UI
- [x] 7.2 Verify English still works as the default when no locale is set
