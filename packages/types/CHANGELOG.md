# Changelog - @sangsakala/types

All notable changes to this package will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-11-11

### Added
- **Drizzle Database Schema SSOT**: 31 PostgreSQL 16 tables extracted 1:1 from `sangsakala-api/src/db/schema.ts` without destructive changes.
- **Inferred Model Types**: `Select<Table>` and `Insert<Table>` models for all 31 tables using Drizzle's `InferSelectModel` and `InferInsertModel`.
- **Tournament & Scoring DTOs**: Typed contracts for events, categories, scoring queue, rambahan scores, and shoot-off.
- **WebSocket Contracts**: Strictly-typed socket event names (`livescore_updated`, `item_locked`, `item_unlocked`, `bracket_updated`, `global_state_changed`, `score_update`, `queue_completed`, `ranking_changed`) and their payload types.
- **Auth Contracts**: `UserTokenPayload`, role guards, and 6-Role Finance RBAC (`platform_admin`, `org_admin`, `approver`, `treasurer`, `applicant`, `auditor`).
