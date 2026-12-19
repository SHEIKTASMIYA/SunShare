# SunShare — ML Integration Summary

## Architecture Overview

SunShare integrates the Python FastAPI ML service (`datasets/sunshare-ml/`) into the existing **React + Java Spring Boot + MySQL** stack without bypassing Spring Boot security or altering existing business workflows:

```text
React Frontend (localhost:5173)
   │  axios + X-User-Id header
   ▼
Spring Boot Backend (localhost:8080)
   ├── Auth & Ownership Checks (UserDAO, InstallationDAO, EnergyReadingDAO)
   ├── Approved-Only Monthly Aggregation (AiStorageDAO -> MySQL energy_readings)
   ├── Non-Destructive AI Persistence (ai_anomaly_alerts, ai_prediction_logs, ai_recommendations)
   └── MlServiceClient (RestClient, timeouts, optional X-Internal-API-Key)
          │
          ▼
Python FastAPI ML Service (127.0.0.1:8000)
   ├── GET  /health
   ├── GET  /ml/models/status
   ├── POST /ml/anomaly/detect
   ├── POST /ml/consumption/predict
   ├── POST /ml/generation/predict
   └── POST /ml/recommendations/generate
```

React **never** communicates directly with Python FastAPI.

---

## Files Created & Modified

### Spring Boot Backend (`src/main/java/com/sample/sunshare/`)
- **Created:**
  - `ml/MlServiceClient.java` — `RestClient` HTTP client with configurable base URL, connect/read timeouts, and `X-Internal-API-Key` header.
  - `ml/MlServiceUnavailableException.java` — Runtime exception for graceful degradation when FastAPI is offline.
  - `ml/dto/*.java` — 12 Java 17 `record` DTOs (`HealthResponse`, `ModelStatusItem`, `ModelsStatusResponse`, `AnomalyDetectRequest`, `AnomalyDetectResponse`, `ConsumptionPredictRequest`, `ConsumptionPredictResponse`, `GenerationPredictRequest`, `GenerationPredictResponse`, `RecommendationsRequest`, `RecommendationItem`, `RecommendationsResponse`).
  - `dao/AiStorageDAO.java` — `JdbcTemplate` repository for `ai_anomaly_alerts`, `ai_prediction_logs`, `ai_recommendations`, and `APPROVED`-only monthly aggregations from `energy_readings`.
  - `service/MlIntegrationService.java` — Coordinates user/ownership/role checks, approved-only history extraction, caching, graceful fallback, and ML calls.
  - `controller/AiController.java` — REST endpoints under `/api/ai/**`.
- **Modified:**
  - `src/main/resources/application.properties` — Added `sunshare.ml.*` properties.
  - `service/EnergyReadingService.java` — Added non-blocking anomaly check hook (`checkReadingSilentlyOnSubmit`) after reading insertion; never auto-rejects readings.
- **Tests Created:**
  - `src/test/java/com/sample/sunshare/ml/MlServiceClientTest.java`
  - `src/test/java/com/sample/sunshare/service/MlIntegrationServiceTest.java`

### Database Migration
- **Created:** `schema_ai_migration.sql` — Non-destructive, idempotent `CREATE TABLE IF NOT EXISTS` statements for `ai_anomaly_alerts`, `ai_prediction_logs`, and `ai_recommendations`.

### React Frontend (`frontend/src/`)
- **Created:**
  - `services/aiService.js` — Axios client calling Spring Boot `/api/ai/**` endpoints.
  - `pages/common/AiInsightsPage.jsx` — Role-aware AI & ML Insights UI (overview KPIs, consumption & generation charts, anomaly review queue, recommendations, model status).
- **Modified:**
  - `services/api.js` — Request interceptor attaching `X-User-Id` from `sessionStorage`.
  - `App.jsx` — Added `/prosumer/ai-insights`, `/member/ai-insights`, and `/coordinator/ai-insights`.
  - `layouts/ProsumerLayout.jsx`, `layouts/MemberLayout.jsx`, `layouts/CoordinatorLayout.jsx` — Added `AI & ML Insights` sidebar navigation item.

---

## Model Prototypes & Limitations
- **Anomaly Detection (`monthly_statistical_fallback`)**: Uses statistical checks against prior `APPROVED` monthly SunShare readings and installation capacity. Flag-only; never auto-rejects readings.
- **Consumption Prediction (`rf_short_history_monthly_prototype` / `rf_seasonal_monthly_prototype`)**: Prototype models trained on external residential data. Falls back to `history_mean_fallback` (1–2 months) or `insufficient_history` (`null` prediction when 0 approved months exist).
- **Solar Generation Prediction (`rf_specific_yield_scaled_prototype`)**: Prototype model scaled by `installations.capacity_kw`. Without weather inputs, uses `weather_source = "not_provided"` fallback.
- **Recommendations (`hybrid_rule_based`)**: Estimates potential solar surplus and energy-saving opportunities. SunShare **does not** physically transfer electricity between homes or guarantee savings.
- **Note on `backend/` folder**: The active tracked Spring Boot source in this repository is at the root (`src/`, `pom.xml`); the untracked `backend/` directory was left untouched.
