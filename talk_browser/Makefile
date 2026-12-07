APP_ID     = talk_browser
# Dev stack service; COMPOSE_PROJECT_NAME selects the stack.
COMPOSE    = docker compose -f ../docker-compose.yml
SERVICE    = nextcloud
APP_DIR    = /apps-dev/$(APP_ID)
PHAR       = translationtool.phar
TRANS_DIR  = translationfiles
# Folders a Nextcloud server needs at runtime; only these are archived.
RUNTIME_DIRS = appinfo lib templates js img l10n
STAGE_DIR  = ../build/$(APP_ID)

.PHONY: help build check-version stage archives release l10n-extract l10n-compile

help:
	@echo "Available targets:"
	@echo "  build          Build JS/CSS assets (runs npm run build)"
	@echo "  check-version  Fail unless appinfo/info.xml and package.json declare the same version"
	@echo "  stage          Copy the runtime files to ../build/talk_browser (wiped first)"
	@echo "  archives       Pack ../build/talk_browser into versioned .zip and .tar.gz archives, without rebuilding"
	@echo "  release        Check versions, then build and package the app into versioned .zip and .tar.gz archives"
	@echo "  l10n-extract   Extract translatable strings into translationfiles/templates/$(APP_ID).pot"
	@echo "  l10n-compile   Compile .po files in translationfiles/<lang>/ into l10n/<lang>.json and l10n/<lang>.js"

build:
	npm run build

# Nextcloud installs the version in info.xml; the archive is named after the
# version in package.json. Refuse to release when the two disagree.
check-version:
	@node scripts/check-version.js

release: check-version build stage archives

# Copy the runtime folders to ../build/talk_browser, wiping any earlier stage
# so a stale file (such as an old appinfo/signature.json) never ships. The
# App Store workflow code-signs this folder between `stage` and `archives`.
stage:
	rm -rf $(STAGE_DIR)
	mkdir -p $(STAGE_DIR)
	cp -R $(RUNTIME_DIRS) $(STAGE_DIR)/
	@echo "Runtime files staged in $(STAGE_DIR)"

# Pack the staged folder as it stands into the zip (manual installs) and the
# tar.gz (App Store), both next to the talk_browser/ folder. Does not rebuild.
archives:
	$(eval VERSION := $(shell node -p "require('./package.json').version"))
	@test -d $(STAGE_DIR) || { echo "Nothing staged in $(STAGE_DIR); run make stage first" >&2; exit 1; }
	rm -f ../$(APP_ID)-$(VERSION).zip ../$(APP_ID)-$(VERSION).tar.gz
	cd $(STAGE_DIR)/.. && zip -qr ../$(APP_ID)-$(VERSION).zip $(APP_ID)
	tar -czf ../$(APP_ID)-$(VERSION).tar.gz -C $(STAGE_DIR)/.. $(APP_ID)
	@echo "Release archives written to ../$(APP_ID)-$(VERSION).zip and ../$(APP_ID)-$(VERSION).tar.gz"

l10n-extract: $(PHAR)
	@echo "Copying $(PHAR) to service $(SERVICE):$(APP_DIR)/$(PHAR) ..."
	$(COMPOSE) cp $(PHAR) $(SERVICE):$(APP_DIR)/$(PHAR)
	@echo "Running string extraction inside service ..."
	$(COMPOSE) exec -T -u 0 $(SERVICE) php $(APP_DIR)/$(PHAR) create-pot-files
	@echo "Copying extracted template back to host ..."
	$(COMPOSE) cp $(SERVICE):$(APP_DIR)/translationfiles/. $(TRANS_DIR)/
	@echo "Extraction complete. Template written to $(TRANS_DIR)/templates/$(APP_ID).pot"

l10n-compile: $(PHAR)
	@echo "Copying $(PHAR) to service $(SERVICE):$(APP_DIR)/$(PHAR) ..."
	$(COMPOSE) cp $(PHAR) $(SERVICE):$(APP_DIR)/$(PHAR)
	@echo "Copying .po files to service ..."
	$(COMPOSE) cp $(TRANS_DIR)/. $(SERVICE):$(APP_DIR)/translationfiles/
	@echo "Compiling translations inside service ..."
	$(COMPOSE) exec -T -u 0 $(SERVICE) php $(APP_DIR)/$(PHAR) convert-po-files
	@echo "Copying compiled l10n files back to host ..."
	$(COMPOSE) cp $(SERVICE):$(APP_DIR)/l10n/. l10n/
	@echo "Compilation complete. Compiled files written to l10n/"
