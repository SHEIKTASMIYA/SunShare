# SunShare — Frontend AI Features

## Navigation & Routes
The **AI & ML Insights** page (`frontend/src/pages/common/AiInsightsPage.jsx`) is integrated into all three role-based layouts:
- **Prosumer**: `/prosumer/ai-insights`
- **Community Member**: `/member/ai-insights`
- **Cooperative Coordinator**: `/coordinator/ai-insights`

All requests go through `frontend/src/services/aiService.js` and `frontend/src/services/api.js` (which attaches `X-User-Id` from `sessionStorage`) to Spring Boot `/api/ai/**`.

## UI Sections Included
1. **AI Dashboard Overview**: KPI cards for Predicted Consumption, Predicted Solar Generation (when applicable), Anomaly Alerts (with pending coordinator review count), and Active Recommendations (with informational surplus/balance notice).
2. **Consumption Prediction**: Recharts bar chart comparing chronological `APPROVED` monthly consumption against the predicted next-month value, plus `modelMode`, `fallbackUsed`, confidence bounds, and explanation.
3. **Solar Generation Prediction**: Recharts line chart for Prosumers/installations with optional Weather Context inputs (never fabricated if left blank), `weatherSource`, `modelMode`, and prototype limitations.
4. **Anomaly Detection & Review Queue**: Displays reading anomaly status, score, flags, explanation, and review status. Users can trigger on-demand checks on their readings; Coordinators can open a Review Modal to acknowledge, verify, or dismiss alerts.
5. **Energy-Saving Recommendations**: Priority-badged (`HIGH`, `MEDIUM`, `LOW`) cards with explanation, supporting metrics, suggested action, platform disclaimer, and Dismiss action.
6. **ML Model & Service Status**: Live status cards for `anomaly`, `consumption`, `generation`, and `recommendations`, showing prototype/fallback readiness and graceful offline degradation banners if Python FastAPI is stopped.
