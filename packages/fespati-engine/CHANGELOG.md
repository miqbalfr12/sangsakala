# Changelog — @sangsakala/fespati-engine

## 1.0.0 (2026-11-11)

### Features
- Initial release of zero-dependency pure TypeScript tournament scoring engine.
- Polymorphic Strategy Pattern for 7 target faces: `RING_6`, `RING_5`, `MEGA_MENDUNG`, `BANDULAN`, `RING_PUTA`, `PUTA`, `ZHAMBY`.
- Extensible `targetFaceRegistry` with `ConfigurableTargetFaceStrategy` for custom JSON-defined targets.
- Dual-mode Shootoff evaluator: 1v1 Aduan head-to-head closest tie-break & multi-participant Kualifikasi/Eliminasi rank tie resolving.
- Universal geometric bracket seeding and advancement routes for 2, 4, 8, 16, 32, and 64 competitors with Semifinal loser bronze match feeder.
- G-BT (Gelombang, Bantalan, Target) slot packing with manual override preservation & official category exemption.
- Canonical category ordering with exhibition badge tag support.
- Dynamic expected arrow count validation (`maxRambahan * arrowsPerRambahan`).
- Automatic `jml0` and `jmlMiss` tracking.
