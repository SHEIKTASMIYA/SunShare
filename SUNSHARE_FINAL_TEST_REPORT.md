# SunShare — Final End-to-End Verification & Test Report

**Date:** 2026-12-19  
**Environment Verified Live:**
- React Vite Dev Server: `http://localhost:5173` (PID `32168`, HTTP `200`)
- Spring Boot Backend: `http://localhost:8080` (PID `33428`, connected to MySQL `sunshare_db`)
- Python FastAPI ML Service: `http://127.0.0.1:8000` (PID `14548`, `status: "ok"`)
- MySQL Service: `MySQL80` (`localhost:3306/sunshare_db`)

---

## 1. Test Classification Summary

| # | Test / Verification | Status | Observed Result |
|---|---|---|---|
| 1 | Python ML `pytest` suite (`datasets/sunshare-ml`) | **PASSED** | `19 passed, 0 failed` |
| 2 | Live FastAPI ML HTTP smoke tests (`:8000`) | **PASSED** | `/health` (`ok`), `/ml/models/status`, `/ml/anomaly/detect`, `/ml/consumption/predict`, `/ml/generation/predict`, `/ml/recommendations/generate` all returned `200 OK` |
| 3 | Spring Boot unit & MockMvc tests (`.\mvnw.cmd test`) | **PASSED** | `14 passed, 0 failed` (`AiControllerTest`: 5, `MlIntegrationServiceTest`: 5, `MlServiceClientTest`: 2, `AuthTokenServiceTest`: 2) |
| 4 | Spring Boot ↔ Live MySQL connection | **PASSED** | `GET /api/communities`, `GET /api/users`, `GET /api/installations`, `GET /api/readings` returned live `sunshare_db` records |
| 5 | AI tables creation & persistence (`ai_anomaly_alerts`, `ai_prediction_logs`, `ai_recommendations`) | **PASSED** | Tables created idempotently by `AiStorageDAO.ensureTablesExist()`; alerts, predictions, reviews, and dismissals persisted and retrieved |
| 6 | `APPROVED`-only aggregation & exclusion of `PENDING`/`REJECTED` | **PASSED** | Community 1 `approvedMonthlySeries` returned `[{"yr":2026,"mo":11,"generation_kwh":620.00,"consumption_kwh":240.00},{"yr":2026,"mo":12,"generation_kwh":1500.00,"consumption_kwh":1200.00}]` — excluding Reading `2` (`PENDING`, `180 kWh`) and Reading `3` (`REJECTED`, `9999 kWh`); test prosumer forecast used `months=3` (excluding `REJECTED` `9999` and `PENDING` `1500`) |
| 7 | Feature A: Live Anomaly Detection & Coordinator Review | **PASSED** | Submitting `1500 kWh` after 3 approved baseline months (`250, 260, 255`) flagged `anomaly_detected=True`, `anomaly_score=0.9900`, `requires_review=True`, `flags=["CONSUMPTION_HIGH_OUTLIER"]`, while reading stayed `PENDING` (never auto-rejected). Coordinator `PATCH /api/ai/anomalies/{id}/review` updated `review_status=ACKNOWLEDGED` in MySQL |
| 8 | Feature B: Live Consumption Prediction | **PASSED** | `POST /api/ai/predictions/consumption` returned `predictedConsumptionKwh=863.74` (`rf_short_history_monthly_prototype`, `months=3`) |
| 9 | Feature C: Live Solar Generation Prediction | **PASSED** | `POST /api/ai/predictions/generation` for `5.0 kW` test installation returned `predictedGenerationKwh=668.55` (`capacity_factor_fallback`) |
| 10 | Feature D: Live Recommendations & Dismissal | **PASSED** | `POST /api/ai/recommendations/generate` returned `2` persisted recommendations; `PATCH /api/ai/recommendations/{id}/dismiss` updated `status=DISMISSED` in MySQL |
| 11 | Registration, Login & Password Handling | **PASSED** | `POST /api/auth/register` & `POST /api/auth/login` returned `200 OK` with BCrypt-hashed passwords and signed `authToken`; wrong password returned `401 Unauthorized` |
| 12 | Cross-User & Role Isolation (`Authorization: Bearer`) | **PASSED** | Unauthenticated `/api/ai/models/status` → `403`; tampered token → `403`; Test Prosumer accessing existing Installation `1` (User `2`) → `403`; Test Prosumer checking Reading `1` (User `2`) → `403`; Test Member accessing User `2` consumption → `403`; Test Member reviewing anomaly → `403` |
| 13 | React Lint, Production Build & Isolation Check | **PASSED** | `npm run lint`: `0 errors, 0 warnings`; `npm run build`: `1.54s`; `http://localhost:5173/`: `200 OK`; zero direct `:8000` or `/ml/` calls in `frontend/src/` |
| 14 | Automated Browser UI Walkthrough (Chrome DevTools) | **BLOCKED** | Chrome remote debugging was not active (`%LOCALAPPDATA%\Google\Chrome\User Data\DevToolsActivePort` not found) |

---

## 2. Live Database & Test Records Notes

- **Existing Database Records Observed (Not Modified):**
  - Communities: `1` community (`communityId: 1`)
  - Installations: `installationId: 1` (`userId: 2`, `6.5 kW`), `installationId: 2` (`userId: 4`, `20.0 kW`) → total active capacity `26.5 kW`
  - Readings:
    - `readingId: 1` (`userId: 2`, `2026-11`, `620 / 240 kWh`, `APPROVED`)
    - `readingId: 2` (`userId: 3`, `2026-11`, `0 / 180 kWh`, `PENDING`)
    - `readingId: 3` (`userId: 2`, `2026-10`, `9999 / 200 kWh`, `REJECTED`)
    - `readingId: 4` (`userId: 4`, `2026-12`, `1500 / 1200 kWh`, `APPROVED`)
- **Temporary Test Records Created During Live E2E Verification:**
  - Test users (`e2e_coord_*@test.local`, `e2e_pros_*@test.local`, `e2e_mem_*@test.local`, `e2e_c2_*`, `e2e_p2_*`, `e2e_m2_*`, `e2e_p3_*`), test installations (`installationId: 3+`), and test readings were created via REST APIs to verify end-to-end persistence without altering existing users' passwords or readings.
  - Note: Existing `energy_readings` / `users` APIs do not expose hard-delete endpoints for readings, and direct `mysql` CLI credentials were not accessed by the agent; these clearly labeled `@test.local` records remain in `sunshare_db` unless removed by the database owner.

---

## 3. Security Inspection of HMAC Bearer Token (`AuthTokenService`)

- **Signature Validation:** Uses `HmacSHA256` with constant-time comparison (`MessageDigest.isEqual`).
- **Expiration:** Enforces a 24-hour TTL (`DEFAULT_TTL_SECONDS = 86400L`) against `issuedAt`.
- **User & Role Validation:** Token payload carries `userId:role:issuedAt`, and `MlIntegrationService.requireAuthenticatedUser` re-queries `UserDAO.getUserById(userId)` on every request to verify the user still exists and `accountStatus == "ACTIVE"`.
- **Secret Management & Limitation:** Uses `${sunshare.auth.token-secret:}` when configured, falling back to a `SecureRandom` 256-bit key per JVM startup (so restarting Spring Boot invalidates prior tokens).
- **Password Handling:** `UserService` hashes passwords with BCrypt (`spring-security-crypto`).
- **Legacy Endpoints Note:** Pre-existing non-AI controllers (`/api/readings`, `/api/installations`, `/api/users`, etc.) were preserved untouched as requested and do not enforce `Authorization: Bearer` headers; only `/api/ai/**` enforces the signed Bearer token.

---

## 4. Remaining Limitations

1. **Automated Browser UI Testing:** Live DOM interaction in Chrome could not be executed because Chrome DevTools remote debugging (`DevToolsActivePort`) was not enabled. Manual inspection in your browser at `http://localhost:5173/login` is recommended.
2. **Test Cleanup:** Temporary `@test.local` users and their test readings/installations created during live API verification remain in `sunshare_db` because no hard-delete endpoint exists for `energy_readings`.
