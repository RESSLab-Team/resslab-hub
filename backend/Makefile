# Per-checkout overrides (git worktrees export these from .env.worktree, see
# docs/worktree-dev-environment.md); the main checkout keeps the defaults.
BACKEND_PORT ?= 8000
RESSLAB_DATA_DIR ?= ../../resslab-hub-data

.PHONY: help
help: ## Show available targets
	@grep -E '^[a-zA-Z_%-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-28s\033[0m %s\n", $$1, $$2}'

# `benchmark` collides with the benchmark/ directory; mark targets phony so make
# always runs the recipe instead of treating the directory as an up-to-date file.
.PHONY: install swot-update dev test test-cov benchmark bench-rows lint lint-check sample-data

install:                ## uv sync
	uv sync

swot-update:            ## bump pyswot to the latest JetBrains swot snapshot (academic emails), print its swot commit
	uv lock --upgrade-package pyswot
	uv sync
	@uv run python -c "import pyswot.vendor.tlds as m; print(open(m.__file__).read().splitlines()[1])"

dev:                    ## uvicorn with reload on BACKEND_PORT (default 8000); log level info, debug would log every SQL statement
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run uvicorn resslab_hub.main:app --reload --log-level info --port $(BACKEND_PORT)

# Tunnels POSTGRES_HOST:POSTGRES_PORT through the sandbox proxy for agents;
# outside the Claude Code sandbox it just runs the command.
WITH_DB = python3 ../scripts/with-db.py

test:                   ## pytest (needs the database, uses POSTGRES_TEST_DB; reachable from the agent sandbox through scripts/with-db.py)
	$(WITH_DB) uv run pytest

test-cov:               ## pytest with coverage: terminal summary + HTML report in htmlcov/index.html
	$(WITH_DB) uv run pytest --cov --cov-report=term-missing --cov-report=html

ROWS ?= 5000
ROUNDS ?= 50
benchmark:              ## performance benchmark against a throwaway DB (needs make dev-database); make benchmark ROWS=20000 ROUNDS=100
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" $(WITH_DB) uv run python -m benchmark.benchmark --rows $(ROWS) --rounds $(ROUNDS)

BENCH_DB ?= braces
BENCH_ROWS ?= 10000
BENCH_OUT ?= .benchmark-tmp
bench-rows:             ## resample a real CSV up to BENCH_ROWS for the dashboard benchmark; BENCH_DB=connections BENCH_OUT=.benchmark-tmp-300
	uv run python -m benchmark.bootstrap_rows $(BENCH_DB) --rows $(BENCH_ROWS) --out $(BENCH_OUT)

lint:                   ## ruff check --fix + ruff format, all files
	uv run ruff check --fix .
	uv run ruff format .

lint-check:             ## same as lint, but only checks (CI and pre-push)
	uv run ruff check .
	uv run ruff format --check --diff .

EXPERIMENTS ?= 15
OUTLIERS ?= 3
sample-data:            ## test batches for /contribute/new, rows from real DB records, curves from the data repo; EXPERIMENTS=15 OUTLIERS=3
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python ../sample-data/generate.py \
		--experiments $(EXPERIMENTS) --outliers $(OUTLIERS) --data-dir $(RESSLAB_DATA_DIR)

validate-data:          ## list the validate-<type> targets
	@echo "Usage: make validate-<type>, with the backend running on BACKEND_PORT"
	@echo "Types: braces, columns, connections, material, residual-stresses, hss-columns,"
	@echo "       eccentric-braced-frames, tensile-coupons, ductile-fractures, column-bases"

# the three material types live under material/, the other folders match the type name
VALIDATE_DIR_material = material/cyclic_coupons
VALIDATE_DIR_tensile-coupons = material/tensile_coupons
VALIDATE_DIR_ductile-fractures = material/ductile_fracture

validate-%:             ## tar one folder of the data repo and POST it to /validate on the running backend, e.g. make validate-braces
	@echo "Preparing archive for validating $*..."
	$(eval DIRECTORY=$(or $(VALIDATE_DIR_$*),$(subst -,_,$*)))
	$(eval TAR_NAME=$(notdir $(DIRECTORY)).tar.gz)
	@echo "Looking for files in: $(RESSLAB_DATA_DIR)/$(DIRECTORY)"
	@ls $(RESSLAB_DATA_DIR)/$(DIRECTORY) || (echo "Directory not found or empty" && exit 1)
	@echo "Creating archive $(TAR_NAME)..."
	tar --exclude-vcs -czf $(TAR_NAME) -C $(RESSLAB_DATA_DIR) $(DIRECTORY)
	@echo ""
	@echo "Executing validation..."
	@# The password goes to curl as a config line on stdin (-K -): never in
	@# argv, where `ps` shows it, nor in the echoed recipe (#264 Low).
	@DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -c "import json; from resslab_hub.config import settings; print('user = ' + json.dumps('user:' + settings.api_password, ensure_ascii=False))" \
		| curl -sS -K - -F "file=@$(TAR_NAME)" "http://localhost:$(BACKEND_PORT)/validate?type=all-$*" | jq .
	@echo ""
	@echo "Cleaning up temporary file..."
	rm -f $(TAR_NAME)

database-upgrade:       ## alembic upgrade head (also runs at backend startup)
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run alembic upgrade head

database-upgrade-prod:  ## same with ENV_FOR_DYNACONF=production
	ENV_FOR_DYNACONF=production $(MAKE) database-upgrade

database-downgrade:     ## alembic downgrade -1
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run alembic downgrade -1

database-revision:      ## make database-revision name="what changed", autogenerated migration
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run alembic revision --autogenerate -m "$(name)"

upload-brace:           ## upload braces main CSV + force_displacement/
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader brace $(RESSLAB_DATA_DIR)/braces/steel_braces.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader brace-displacement $(RESSLAB_DATA_DIR)/braces/force_displacement/*.csv

upload-column:          ## upload columns main CSV + the three moment/shortening dirs
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader column $(RESSLAB_DATA_DIR)/columns/steel_columns.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader column-axial-shortening $(RESSLAB_DATA_DIR)/columns/axial_shortening_rotation/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader column-moment-strong $(RESSLAB_DATA_DIR)/columns/moment_rotation_strong/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader column-moment-weak $(RESSLAB_DATA_DIR)/columns/moment_rotation_weak/*.csv

upload-connection:      ## upload connections main CSV + the five series dirs
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection $(RESSLAB_DATA_DIR)/connections/connections.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection-global $(RESSLAB_DATA_DIR)/connections/Global/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection-global-west $(RESSLAB_DATA_DIR)/connections/Global_west/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection-panel-zone $(RESSLAB_DATA_DIR)/connections/Panel_zone/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection-beam $(RESSLAB_DATA_DIR)/connections/Beam_moment_rotation/*.csv
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader connection-beam-west $(RESSLAB_DATA_DIR)/connections/Beam_moment_rotation_west/*.csv

upload-material:        ## upload cyclic coupons (all-material)
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-material $(RESSLAB_DATA_DIR)

upload-residual-stress: ## upload residual stresses
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-residual-stresses $(RESSLAB_DATA_DIR)

upload-hss-column:      ## upload HSS columns
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-hss-columns $(RESSLAB_DATA_DIR)

upload-eccentric-braced-frame: ## upload EBF links
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-eccentric-braced-frames $(RESSLAB_DATA_DIR)

upload-column-base:     ## upload column base connections
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-column-bases $(RESSLAB_DATA_DIR)

upload-tensile-coupon:  ## upload tensile coupons
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-tensile-coupons $(RESSLAB_DATA_DIR)

upload-ductile-fracture: ## upload ductile fracture
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all-ductile-fractures $(RESSLAB_DATA_DIR)

precompute-sem:         ## SEM TIFs to WebP + dimple JSONs in sem/_webp/; without DRY_RUN=1 also uploads to the CDN (S3_* in secrets/.env)
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run --group sem python data/precompute_sem.py $(RESSLAB_DATA_DIR)

precompute-fracture-figures: ## redraw the per-specimen ductile-fracture SVGs (committed)
	uv run --group figures python data/precompute_fracture_figures.py $(RESSLAB_DATA_DIR)

upload-data:            ## upload everything from RESSLAB_DATA_DIR; REBUILD=1 empties the tables first (~1 min)
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all $(RESSLAB_DATA_DIR) $(if $(REBUILD),--rebuild)

upload-data-light:      ## same with one measurement file per series type (~30 s); the ~20 MB dataset behind make db-template-light
	DOTENV_PATH_FOR_DYNACONF="../secrets/.env" uv run python -m resslab_hub.data.uploader all $(RESSLAB_DATA_DIR) --series-limit 1

transform-data:         ## regenerate the frontend section CSVs from the data repo
	uv run python data/csv_transformer.py aisc $(RESSLAB_DATA_DIR)/connections/component/aisc.csv ../frontend/src/assets/connection/aisc-sections.csv
	uv run python data/csv_transformer.py european $(RESSLAB_DATA_DIR)/connections/component/european.csv ../frontend/src/assets/connection/european-sections.csv
	uv run python data/csv_transformer.py japanese $(RESSLAB_DATA_DIR)/connections/component/japanese.csv ../frontend/src/assets/connection/japanese-sections.csv
	uv run python data/hss_csv_transformer.py aisc $(RESSLAB_DATA_DIR)/hss_columns/sections/aisc.csv ../frontend/src/assets/hss/hss-aisc-sections.csv
	uv run python data/hss_csv_transformer.py european $(RESSLAB_DATA_DIR)/hss_columns/sections/european.csv ../frontend/src/assets/hss/hss-european-sections.csv
	uv run python data/hss_csv_transformer.py japanese $(RESSLAB_DATA_DIR)/hss_columns/sections/japanese.csv ../frontend/src/assets/hss/hss-japanese-sections.csv

generate-model:         ## regenerate ORM models and Pydantic schemas from the data dictionaries
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/braces/steel_braces_data_dictionary.csv \
		resslab_hub/models/database/brace.py \
		resslab_hub/models/api.py brace
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/columns/steel_columns_data_dictionary.csv \
		resslab_hub/models/database/column.py \
		resslab_hub/models/api.py column
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/connections/connections_data_dictionary.csv \
		resslab_hub/models/database/connection.py \
		resslab_hub/models/api.py connection
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/hss_columns/hss_columns_data_dictionary.csv \
		resslab_hub/models/database/hss_column.py \
		resslab_hub/models/api.py hss_column
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/material/cyclic_coupons/steel_material_data_dictionary.csv \
		resslab_hub/models/database/material.py \
		resslab_hub/models/api.py material
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/residual_stresses/residual_stresses_data_dictionary.csv \
		resslab_hub/models/database/residual_stress.py \
		resslab_hub/models/api.py residual_stress
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/eccentric_braced_frames/eccentric_braced_frames_data_dictionary.csv \
		resslab_hub/models/database/eccentric_braced_frame.py \
		resslab_hub/models/api.py eccentric_braced_frame
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/material/tensile_coupons/tensile_coupons_data_dictionary.csv \
		resslab_hub/models/database/tensile_coupon.py \
		resslab_hub/models/api.py tensile_coupon
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/material/ductile_fracture/ductile_fracture_data_dictionary.csv \
		resslab_hub/models/database/ductile_fracture.py \
		resslab_hub/models/api.py ductile_fracture
	uv run python data/generate_model.py \
		$(RESSLAB_DATA_DIR)/column_bases/column_bases_data_dictionary.csv \
		resslab_hub/models/database/column_base.py \
		resslab_hub/models/api.py column_base
	uv run python -m resslab_hub.data.columns ../database-columns.json
