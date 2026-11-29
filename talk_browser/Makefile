APP_ID     = talk_browser
# Dev stack service; COMPOSE_PROJECT_NAME selects the stack.
COMPOSE    = docker compose -f ../docker-compose.yml
SERVICE    = nextcloud
APP_DIR    = /apps-dev/$(APP_ID)
PHAR       = translationtool.phar
TRANS_DIR  = translationfiles

.PHONY: help build check-version release l10n-extract l10n-compile

help:
	@echo "Available targets:"
	@echo "  build          Build JS/CSS assets (runs npm run build)"
	@echo "  check-version  Fail unless appinfo/info.xml and package.json declare the same version"
	@echo "  release        Check versions, then build and package the app into a versioned zip archive"
	@echo "  l10n-extract   Extract translatable strings into translationfiles/templates/$(APP_ID).pot"
	@echo "  l10n-compile   Compile .po files in translationfiles/<lang>/ into l10n/<lang>.json and l10n/<lang>.js"

build:
	npm run build

# Nextcloud installs the version in info.xml; the archive is named after the
# version in package.json. Refuse to release when the two disagree.
check-version:
	@node scripts/check-version.js

release: check-version build
	$(eval VERSION := $(shell node -p "require('./package.json').version"))
	@echo "Building release archive for $(APP_ID) v$(VERSION) ..."
	cd .. && zip -r $(APP_ID)-$(VERSION).zip \
		$(APP_ID)/appinfo \
		$(APP_ID)/lib \
		$(APP_ID)/templates \
		$(APP_ID)/js \
		$(APP_ID)/img \
		$(APP_ID)/l10n
	@echo "Release archive written to ../$(APP_ID)-$(VERSION).zip"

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
