# Browser release. Other platforms keep using tools/build.py directly.
PYTHON ?= python3
GAME_DIR ?= game
PORT ?= 8788
WEB_BIN := .local/wasm/release/bin
WEB_DIST := out/dist/web
LAUNCHER_DIR ?= out/web-launcher
LAUNCHER_REF ?= main

.PHONY: web web-dist web-test web-serve web-clean
web:
	$(PYTHON) tools/build.py --target=wasm --release

# CI gets a clean checkout on every run. A local clone can be supplied
# with LAUNCHER_DIR to test changes across the two projects.
ifeq ($(LAUNCHER_DIR),out/web-launcher)
$(LAUNCHER_DIR)/package.json:
	git clone --depth 1 --branch $(LAUNCHER_REF) https://github.com/portarium/web-launcher.git $(LAUNCHER_DIR)

$(LAUNCHER_DIR)/package-lock.json: $(LAUNCHER_DIR)/package.json
	@test -f $@

web-launcher: $(LAUNCHER_DIR)/node_modules/.portarium-ready
$(LAUNCHER_DIR)/node_modules/.portarium-ready: $(LAUNCHER_DIR)/package.json $(LAUNCHER_DIR)/package-lock.json
	npm ci --prefix $(LAUNCHER_DIR) --no-audit --no-fund
	touch $@
else
web-launcher:
	@test -d $(LAUNCHER_DIR)/node_modules || (echo "Run npm ci in $(LAUNCHER_DIR)"; exit 1)
endif
.PHONY: web-launcher

web-dist: web web-launcher
	"$$(command -v node)" $(LAUNCHER_DIR)/tools/build-port.mjs $(WEB_BIN) $(WEB_DIST) srhd-fpc.js srhd-fpc.wasm

web-test:
	$(PYTHON) -m unittest discover -s tests

web-serve: web
	$(PYTHON) tools/run.py --target=wasm --release --game-dir="$(GAME_DIR)" --port=$(PORT)

web-clean:
	rm -rf .local/wasm/release $(WEB_DIST)
