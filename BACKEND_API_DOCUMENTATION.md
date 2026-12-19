# SunShare — Backend AI/ML API Documentation

All endpoints are hosted by Spring Boot under `/api/ai/**` and require the `X-User-Id` header corresponding to an `ACTIVE` user in `users`.

## Authentication & Authorization Rules
- **PROSUMER**: Can access own consumption/generation predictions, own anomaly alerts, and own recommendations.
- **MEMBER**: Can access own consumption predictions, own anomaly alerts, and own recommendations. Generation forecasts return `applicable: false` when no installation is owned.
- **COORDINATOR**: Can access community-level approved insights, view all anomaly alerts, and review/resolve anomaly alerts.
- Only `energy_readings` with `status = 'APPROVED'` are included in historical baselines. `PENDING` and `REJECTED` readings are excluded. `NULL` consumption values are preserved and never coalesced to `0`.

---

## Endpoints

### 1. `GET /api/ai/dashboard`
Returns the unified AI dashboard payload for the authenticated user.
- **Query Params**: `communityId` (optional, Coordinator), `targetMonth` (optional, 1–12), `targetYear` (optional), `refresh` (boolean, default `false`).
- **Response**: `role`, `userId`, `predictionPeriod`, `modelStatus`, `consumptionPrediction`, `generationPrediction`, `anomalies`, `recommendations`, `recommendationsDisclaimer`, and `communityInsights` (for Coordinators).

### 2. `GET /api/ai/models/status`
Proxies `GET /health` and `GET /ml/models/status` from FastAPI.
- If FastAPI is unreachable, returns `200 OK` with `"mlAvailable": false` and a user-friendly `error` message.

### 3. `GET /api/ai/anomalies`
- **PROSUMER / MEMBER**: Returns anomaly alerts belonging to the caller.
- **COORDINATOR**: Returns all anomaly alerts (optionally filtered by `?communityId=`).

### 4. `POST /api/ai/anomaly/check/{readingId}`
Runs `POST /ml/anomaly/detect` on the specified reading using only prior `APPROVED` readings for that user/installation, and persists the result in `ai_anomaly_alerts`. Never auto-rejects the reading.

### 5. `PATCH /api/ai/anomalies/{id}/review` (Coordinator Only)
Updates coordinator review status on an anomaly alert.
- **Body**: `{ "reviewStatus": "ACKNOWLEDGED" | "APPROVED" | "REJECTED" | "DISMISSED", "reviewNotes": "..." }`

### 6. `GET /api/ai/predictions/consumption` & `POST /api/ai/predictions/consumption`
Returns cached (`GET`) or freshly computed (`POST`) monthly consumption forecast from `APPROVED` history.
- **Optional Body (`POST`)**: `{ "userId": 1, "installationId": 1, "targetMonth": 1, "targetYear": 2027 }`

### 7. `GET /api/ai/predictions/generation` & `POST /api/ai/predictions/generation`
Returns cached (`GET`) or freshly computed (`POST`) monthly solar generation forecast using `installations.capacity_kw` (kW).
- **Optional Body (`POST`)**: `{ "installationId": 1, "targetMonth": 5, "targetYear": 2026, "dailyIrradiationKwhM2": 5.5, "ambientTempMeanC": 29.0, "ambientTempMaxC": 35.0, "daylightHours": 12.5, "weatherSource": "user_provided" }`

### 8. `GET /api/ai/recommendations` & `POST /api/ai/recommendations/generate`
Retrieves active recommendations (`GET`) or generates and stores new recommendations (`POST /ml/recommendations/generate`).

### 9. `PATCH /api/ai/recommendations/{id}/dismiss`
Marks a recommendation as `DISMISSED` in `ai_recommendations` (owner or Coordinator only).
