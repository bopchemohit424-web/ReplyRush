# Dependency security status

Audit reviewed on 2026-12-11 with the npm registry reachable. No APK was built.

## Current audit result

- `npm audit`: 22 moderate, 0 high, 0 critical.
- `npm audit --omit=dev`: 3 moderate, 0 high, 0 critical.
- Before this remediation: 28 total (23 moderate, 4 high, 1 critical); production-only audit reported 10 (5 moderate, 4 high, 1 critical).
- The Expo SDK 58 online compatibility check passes after the dependency updates.

The audit's remaining forced fix suggestions are not suitable for this application: it proposes downgrading Expo to 52.0.49 or changing Jest to 30.4.2. Neither is applied. Expo SDK 58 and the Expo-recommended Jest 30.5.2 are retained.

## Resolved findings

- `cross-spawn` is now 7.1.2. It is reached through Expo spawn tooling, React Native developer middleware, and the test runner. This resolves the critical Windows command/argument injection advisories for versions below 7.1.1. This package is build/development tooling and is not expected in the Android app bundle.
- `node-forge` is now 1.4.4 via Expo CLI code-signing certificates; the audited vulnerable range ended at 1.4.3. The affected certificate and crypto operations are tooling paths, not ReplyRush screen code.
- `ws` is now 7.5.15 and 8.23.2 in Metro, Expo CLI, React Native developer middleware, and Jest's jsdom tree. Both versions are above the audited vulnerable ranges. These are development/build server dependencies, not app-screen code.
- Updating Expo to 58.1.2 brought in `@expo/cli` 58.1.24, removing the affected Zod dependency from that CLI path.

These findings were important for the local development and build environment. In particular, the critical cross-spawn issue concerned Windows process launching. Dependency audit classification alone does not prove whether any package is present in a generated APK; none was built for this review.

## Remaining moderate findings

### `minimatch` through Expo fingerprinting

The installed `minimatch` 10.2.6 remains in the audited range 7.0.0–11.0.7. The path is `expo@58.1.2` → `@expo/fingerprint@0.22.0` → `minimatch`. The advisories concern glob-pattern amplification denial of service and `escape()` matching semantics ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)). npm's proposed fix downgrades Expo to 52.0.49. That would break the SDK 58 requirement and was rejected. The installed fingerprint version still permits the affected minimatch range, so an untested major override was also rejected.

**Exposure:** Expo fingerprinting is used by project tooling/build workflows, not by the app's communication screens. The production-only audit includes it because Expo is a declared application dependency, but that does not establish inclusion in the installed Android binary.

**Mitigation:** Keep Expo SDK 58 locked to the verified compatible package set. Revisit when Expo/fingerprint publishes an SDK-compatible dependency range that permits a patched minimatch release; then rerun Expo validation, typecheck, tests, and Android build validation.

### `glob` and test-tool transitive dependencies

The full audit reports glob-pattern and traversal advisories for affected `glob` versions (including 10.5.0 and 13.0.7) and related `minimatch` instances in the Jest/Expo test toolchain. Paths include Jest core/config/runner/runtime → `test-exclude` → `glob` → `minimatch`, plus the Expo fingerprint path above. The full audit reports 22 moderate findings; the production-only audit reports only the 3 moderate findings associated with Expo fingerprint/minimatch.

**Exposure:** The Jest-side packages run during developer tests. Their reported glob risks depend on crafted patterns or paths reaching those local tooling calls; they are not request-processing endpoints in the Android app.

**Mitigation:** Keep test tools developer-only. Do not apply npm's suggested `jest@30.4.2` downgrade: the online Expo checker requires `~30.5.2`, and the audit also marks 30.4.2 as vulnerable. Do not downgrade `jest-expo` to 56.0.0. Reassess when SDK 58-compatible Jest/Expo tooling releases patched glob dependencies.

## Android dependency compatibility

The online Expo checker now reports the dependencies up to date. React Native Safe Area Context is 5.11.1 and React Native Screens is 4.31.0, matching the SDK check's expected versions. This reduces the risk of reintroducing the earlier `uiImplementation` Safe Area Context error or a Screens/Expo version mismatch, but only an Android build and physical-device run can verify native integration. Neither was performed as part of this remediation.

## Secret scan

No credential-like filenames or common API-key/private-key patterns were found in the scanned project source and tracked files. `.gitignore` excludes environment files, credentials, signing keys, and generated outputs. This pattern scan is not a guarantee against secrets in binary files or ignored local caches.

## Phase 3B.1: Render client-IP trust and rate limiting

The previous development limiter selected the first value from `X-Forwarded-For`. This was not a trustworthy per-client identity: Render's current Render-specific proxy guidance notes that Cloudflare can append to this header, leaving a caller-supplied leftmost value, and recommends `CF-Connecting-IP` for public ingress. The same guidance warns that Render private-network requests bypass Cloudflare, so the header is not guaranteed for every path. Cloudflare also documents that forwarded-IP headers require a verified proxy path before being used for security decisions. See [Render's client-IP guidance](https://render.com/articles/host-pocketbase-on-render) and [Cloudflare's header trust guidance](https://developers.cloudflare.com/fundamentals/reference/http-headers/).

ReplyRush therefore does not use `X-Forwarded-For`, `X-Real-IP`, `CF-Connecting-IP`, or another request header to identify clients. Feedback requests share one process-local sliding-window quota (20 per 60 seconds by default), applied before body parsing and API-key checks. The timestamp deque is bounded by the configured request limit (maximum 1,000). Regression tests change each forwarded-IP header and confirm the quota still applies.

This global limit has a deliberate trade-off: one caller can consume the shared quota and temporarily throttle all other callers. State resets on process restart and is not shared across Render instances or multiple workers. It is a conservative development safeguard, not a distributed abuse-control system. The access key remains mandatory in production and is not placed in the mobile app. Before wider production use, use a shared edge/distributed limiter or establish an authenticated, fully controlled proxy path and test it in the actual Render topology.
