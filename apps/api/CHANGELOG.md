# Changelog — @sangsakala/api

All notable changes to this service will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0] - 2026-11-11

### Added
- **Monorepo Migration**: Re-architected REST API Gateway using Hono.js v4 on native Bun Engine.
- **Port 7350 Shadow Dev Test**: Isolated execution on dev port `7350` and Nginx reverse proxy `https://dev-api.sangsakala.com`.
- **Database sangsakala_v3**: Connected to dedicated, isolated PostgreSQL 16 database with legacy Google Sheets (GAS) columns purged.
- **Polymorphic Shootoff Management**: Implemented `GET /admin/rankings/shootoffs/:categoryId` and `POST /admin/rankings/shootoff` powered by `@sangsakala/engine` (`resolveTiedGroupRankings`, `parseNumericShootoff`, `evaluateAduanShootoff`).
- **Live Score Viewer Route**: High-concurrency endpoint with SingleFlight request deduplication and 3-second micro-cache.
- **Comprehensive Vitest Suite**: 6 automated integration tests covering health, 404, categories, shootoff, and viewer.
