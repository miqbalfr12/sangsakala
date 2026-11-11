# Changelog - @sangsakala/database

All notable changes to this package will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-11-11

### Added
- **PostgreSQL 16 Connection Pooling**: Dedicated client with `postgres.js` high-concurrency settings (`max: 25`, `idle_timeout: 15s`).
- **Drizzle ORM SSOT Client**: Unified `db` client bound to the 31-table schema from `@sangsakala/types`.
- **Factory Function**: `createDatabaseClient(connectionString, options)` for multi-environment isolation (testing, CLI tools, runtime server).
