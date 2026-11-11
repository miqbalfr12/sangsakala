# Changelog - @sangsakala/auth

All notable changes to this package will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-11-11

### Added
- **Anti-DoS PIN Verifier**: In-memory compound key `${pin}:${role}` cache with TTL 10 minutes, cutting verification overhead from 80ms to 0.01ms.
- **PIN Hashing**: Standard bcrypt hashing with configurable salt rounds.
- **In-Memory IP Rate Limiter**: Configurable rate limiting (default: 10 attempts per minute) to thwart brute-force attacks.
- **JWT Signer & Verifier**: Type-safe access token generator and validator utilizing `UserTokenPayload` from `@sangsakala/types`.
