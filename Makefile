UUID := shelf-dock@danilo-salerno.github.io
INSTALL_DIR := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
BUNDLE := dist/$(UUID).shell-extension.zip

JS_FILES := extension.js dock.js shelf3d.js surface2d.js reflections.js tooltip.js windowPreviews.js volumes.js icons.js badges.js intellihide.js trash.js prefs.js
SCHEMA_DIR := schemas
SCHEMA_XML := $(SCHEMA_DIR)/org.gnome.shell.extensions.shelf-dock.gschema.xml
SCHEMA_COMPILED := $(SCHEMA_DIR)/gschemas.compiled

FILES := metadata.json LICENSE stylesheet.css $(JS_FILES) $(SCHEMA_XML) $(SCHEMA_COMPILED)

.PHONY: all schemas check sync-docs build install uninstall enable disable prefs clean

all: build

schemas: $(SCHEMA_COMPILED)

$(SCHEMA_COMPILED): $(SCHEMA_XML)
	glib-compile-schemas --strict $(SCHEMA_DIR)

sync-docs:
	node scripts/sync-docs.mjs

check: schemas
	python3 -c "import json, re; m = json.load(open('metadata.json')); assert m['uuid'] == '$(UUID)'; assert m['shell-version']; vn = m.get('version-name', ''); assert re.fullmatch(r'(?![. ]+$$)[a-zA-Z0-9 .]{1,16}', vn), f'invalid version-name: {vn!r}'; print('metadata.json OK:', m['uuid'], vn, m['shell-version'])"
	glib-compile-schemas --strict --dry-run $(SCHEMA_DIR)
	@if command -v node >/dev/null 2>&1; then \
		for f in $(JS_FILES); do \
			node --input-type=module --check < "$$f" && echo "JS syntax OK: $$f"; \
		done; \
		node scripts/check-geometry.mjs; \
		node scripts/test-units.mjs; \
		node scripts/sync-docs.mjs --check; \
	else \
		echo "node not found; skipping ESM syntax and geometry checks"; \
	fi

build: schemas
	mkdir -p dist
	rm -f $(BUNDLE)
	zip -r $(BUNDLE) $(FILES)
	@echo "Built $(BUNDLE)"

install: build
	rm -rf $(INSTALL_DIR)
	mkdir -p $(INSTALL_DIR)
	unzip -q -o $(BUNDLE) -d $(INSTALL_DIR)
	@echo "Installed to $(INSTALL_DIR)"
	@echo "Restart your GNOME session (log out/in on Wayland) and run 'make enable'."

uninstall:
	rm -rf $(INSTALL_DIR)
	@echo "Removed $(INSTALL_DIR)"

enable:
	gnome-extensions enable $(UUID)

disable:
	gnome-extensions disable $(UUID)

prefs:
	gnome-extensions prefs $(UUID)

clean:
	rm -rf dist $(SCHEMA_COMPILED)
