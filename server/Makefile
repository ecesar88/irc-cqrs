# Local infrastructure (Docker) + database helpers.
# The API runs on the host with `pnpm dev`. Docker provides only the backing services.

.PHONY: help up down restart logs logs-db logs-valkey status clean valkey-cli valkey-monitor migrate migrate-dev migrate-reset seed studio setup

COMPOSE ?= docker compose

help: ## Show the available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

# Infrastructure
up: ## Start the backing services and wait until they are healthy
	$(COMPOSE) up -d --wait

down: ## Stop and remove the containers
	$(COMPOSE) down

restart: down up ## Restart the backing services

logs: ## Stream the logs of all services
	$(COMPOSE) logs -f

logs-db: ## Stream the PostgreSQL logs
	$(COMPOSE) logs -f postgres

logs-valkey: ## Stream the Valkey logs
	$(COMPOSE) logs -f valkey

status: ## Show the status of each service
	$(COMPOSE) ps

clean: ## Remove the containers, networks and volumes (you lose the local data)
	$(COMPOSE) down -v --remove-orphans

# Valkey
valkey-cli: ## Open an interactive valkey-cli session
	$(COMPOSE) exec valkey valkey-cli

valkey-monitor: ## Stream every command that Valkey receives (use it to watch the projector)
	$(COMPOSE) exec valkey valkey-cli monitor

# Database (Prisma, run from the host)
migrate: ## Apply the pending migrations
	pnpm prisma migrate deploy

migrate-dev: ## Create and apply a new migration (optional: name=<migration_name>)
	pnpm prisma migrate dev $(if $(name),--name $(name))

migrate-reset: ## Reset the database: drop it, then apply all migrations again
	pnpm prisma migrate reset

seed: ## Add the seed data to the database
	pnpm prisma db seed

studio: ## Open Prisma Studio
	pnpm prisma studio

setup: up migrate seed ## First setup: start the services, apply the migrations, add the seed data

.DEFAULT_GOAL := help
