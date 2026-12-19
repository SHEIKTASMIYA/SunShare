package com.sample.sunshare.service;

import com.sample.sunshare.dao.AiStorageDAO;
import com.sample.sunshare.dao.CommunityDAO;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.InstallationDAO;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.ml.MlServiceClient;
import com.sample.sunshare.ml.MlServiceUnavailableException;
import com.sample.sunshare.ml.dto.AnomalyDetectRequest;
import com.sample.sunshare.ml.dto.AnomalyDetectResponse;
import com.sample.sunshare.ml.dto.ConsumptionPredictRequest;
import com.sample.sunshare.ml.dto.ConsumptionPredictResponse;
import com.sample.sunshare.ml.dto.GenerationPredictRequest;
import com.sample.sunshare.ml.dto.GenerationPredictResponse;
import com.sample.sunshare.ml.dto.HealthResponse;
import com.sample.sunshare.ml.dto.ModelsStatusResponse;
import com.sample.sunshare.ml.dto.RecommendationItem;
import com.sample.sunshare.ml.dto.RecommendationsRequest;
import com.sample.sunshare.ml.dto.RecommendationsResponse;
import com.sample.sunshare.model.Community;
import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.Installation;
import com.sample.sunshare.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Coordinates authenticated, ownership-verified ML workflows between Spring Boot,
 * MySQL (JdbcTemplate), and the internal Python FastAPI ML service.
 */
@Service
public class MlIntegrationService {

    private static final Logger log = LoggerFactory.getLogger(MlIntegrationService.class);

    @Autowired
    private MlServiceClient mlServiceClient;

    @Autowired
    private AiStorageDAO aiStorageDAO;

    @Autowired
    private UserDAO userDAO;

    @Autowired
    private InstallationDAO installationDAO;

    @Autowired
    private EnergyReadingDAO energyReadingDAO;

    @Autowired
    private CommunityDAO communityDAO;

    @Autowired
    private AuthTokenService authTokenService;

    @Autowired(required = false)
    private WeatherService weatherService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    // -------------------------------------------------------------------------
    // Authorization & Ownership Helpers
    // -------------------------------------------------------------------------

    public User requireAuthenticatedUser(String authorizationHeader) {
        long userId = authTokenService.verifyAndExtractUserId(authorizationHeader);
        User user = userDAO.getUserById(userId);
        if (user == null) {
            throw new SecurityException("Authenticated user not found.");
        }
        if (!"ACTIVE".equalsIgnoreCase(user.getAccountStatus())) {
            throw new SecurityException("Account is not ACTIVE.");
        }
        return user;
    }

    public User requireCoordinator(String authorizationHeader) {
        User user = requireAuthenticatedUser(authorizationHeader);
        if (!"COORDINATOR".equalsIgnoreCase(user.getRole())) {
            throw new SecurityException("Coordinator role is required for this operation.");
        }
        return user;
    }

    public long resolveTargetUserId(User caller, Long requestedUserId) {
        if (requestedUserId == null || requestedUserId <= 0 || requestedUserId == caller.getUserId()) {
            return caller.getUserId();
        }
        if (!"COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            throw new SecurityException("You are not authorized to access another user's AI analytics.");
        }
        User target = userDAO.getUserById(requestedUserId);
        if (target == null) {
            throw new IllegalArgumentException("Target user not found.");
        }
        return target.getUserId();
    }

    public Installation verifyInstallationOwnership(User caller, long installationId) {
        Installation installation = installationDAO.getInstallationById(installationId);
        if (installation == null) {
            throw new IllegalArgumentException("Installation not found: " + installationId);
        }
        if (installation.getUserId() != caller.getUserId()
                && !"COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            throw new SecurityException("You do not own installation " + installationId);
        }
        return installation;
    }

    public EnergyReading verifyReadingOwnership(User caller, long readingId) {
        EnergyReading reading = energyReadingDAO.getReadingById(readingId);
        if (reading == null) {
            throw new IllegalArgumentException("Energy reading not found: " + readingId);
        }
        if (reading.getUserId() != caller.getUserId()
                && !"COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            throw new SecurityException("You do not own reading " + readingId);
        }
        return reading;
    }

    // -------------------------------------------------------------------------
    // Health & Model Status
    // -------------------------------------------------------------------------

    public Map<String, Object> getModelsStatus(User caller) {
        Map<String, Object> result = new LinkedHashMap<>();
        try {
            HealthResponse health = mlServiceClient.getHealth();
            ModelsStatusResponse status = mlServiceClient.getModelsStatus();
            result.put("mlAvailable", true);
            result.put("service", health != null ? health.service() : "sunshare-ml");
            result.put("version", health != null ? health.version() : "1.0.0");
            result.put("modelsLoaded", health != null ? health.modelsLoaded() : Collections.emptyMap());
            result.put("models", status != null ? status.models() : Collections.emptyMap());
            result.put("error", null);
        } catch (MlServiceUnavailableException ex) {
            log.warn("Python ML service unavailable during status check: {}", ex.getMessage());
            result.put("mlAvailable", false);
            result.put("service", "sunshare-ml");
            result.put("modelsLoaded", Collections.emptyMap());
            result.put("models", Collections.emptyMap());
            result.put("error", "Python ML service is currently unavailable. Core SunShare features remain operational.");
        }
        return result;
    }

    // -------------------------------------------------------------------------
    // Feature A: Anomaly Detection (Flag-Only, Never Auto-Rejects)
    // -------------------------------------------------------------------------

    public Map<String, Object> checkReadingAnomaly(User caller, long readingId) {
        EnergyReading reading = verifyReadingOwnership(caller, readingId);
        return runAnomalyCheckForReading(reading);
    }

    /**
     * Safe hook invoked when a new reading is submitted.
     * Never throws if Python ML is down, and never rejects the reading.
     */
    public void checkReadingSilentlyOnSubmit(EnergyReading reading, Long readingId) {
        if (readingId == null) {
            return;
        }
        try {
            EnergyReading persisted = energyReadingDAO.getReadingById(readingId);
            if (persisted != null) {
                runAnomalyCheckForReading(persisted);
            }
        } catch (Exception ex) {
            log.warn("Non-blocking ML anomaly check skipped for reading {}: {}", readingId, ex.getMessage());
        }
    }

    private Map<String, Object> runAnomalyCheckForReading(EnergyReading reading) {
        List<Map<String, Object>> priorApproved = aiStorageDAO.getApprovedMonthlyHistoryForUser(
                reading.getUserId(),
                reading.getInstallationId(),
                reading.getReadingId()
        );

        List<Double> histGen = new ArrayList<>();
        List<Double> histCons = new ArrayList<>();
        for (Map<String, Object> row : priorApproved) {
            Double g = toNullableDouble(row.get("generation_kwh"));
            Double c = toNullableDouble(row.get("consumption_kwh"));
            if (g != null && "INSTALLATION".equalsIgnoreCase(reading.getReadingSource())) {
                histGen.add(g);
            }
            if (c != null) {
                histCons.add(c);
            }
        }

        Double capacityKw = null;
        if (reading.getInstallationId() != null) {
            Installation inst = installationDAO.getInstallationById(reading.getInstallationId());
            if (inst != null && inst.getCapacityKw() > 0) {
                capacityKw = inst.getCapacityKw();
            }
        }

        int month = reading.getPeriodStart().getMonthValue();
        int year = reading.getPeriodStart().getYear();
        Double genKwh = "MEMBER_METER".equalsIgnoreCase(reading.getReadingSource())
                ? null
                : toNullableDouble(reading.getGenerationKwh());
        Double consKwh = toNullableDouble(reading.getConsumptionKwh());

        AnomalyDetectRequest req = new AnomalyDetectRequest(
                month,
                year,
                genKwh,
                consKwh,
                capacityKw,
                histGen,
                histCons,
                reading.getStatus()
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("readingId", reading.getReadingId());

        try {
            AnomalyDetectResponse resp = mlServiceClient.detectAnomaly(req);
            String flagsJson = toJsonSafe(resp.flags());
            aiStorageDAO.upsertAnomalyAlert(
                    reading.getReadingId(),
                    reading.getUserId(),
                    reading.getInstallationId(),
                    reading.getCommunityId(),
                    resp.anomaly(),
                    resp.anomalyScore(),
                    resp.scoreDirection(),
                    resp.modelVersion(),
                    resp.modelMode(),
                    resp.requiresReview(),
                    flagsJson,
                    resp.explanation()
            );

            out.put("mlAvailable", true);
            out.put("anomaly", resp.anomaly());
            out.put("anomalyScore", resp.anomalyScore());
            out.put("scoreDirection", resp.scoreDirection());
            out.put("modelVersion", resp.modelVersion());
            out.put("modelMode", resp.modelMode());
            out.put("requiresReview", resp.requiresReview());
            out.put("flags", resp.flags());
            out.put("explanation", resp.explanation());
            out.put("readingStatus", reading.getStatus());
        } catch (MlServiceUnavailableException ex) {
            log.warn("ML anomaly check unavailable for reading {}: {}", reading.getReadingId(), ex.getMessage());
            out.put("mlAvailable", false);
            out.put("mlCheckStatus", "UNAVAILABLE");
            out.put("error", "ML anomaly detection service is unavailable; reading remains " + reading.getStatus() + ".");
        }
        return out;
    }

    public List<Map<String, Object>> getAnomalies(User caller, Long communityId) {
        if ("COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            return aiStorageDAO.getAllAnomalyAlerts(communityId);
        }
        return aiStorageDAO.getAnomalyAlertsForUser(caller.getUserId());
    }

    public Map<String, Object> reviewAnomalyAlert(
            User coordinator, long alertId, String reviewStatus, String reviewNotes) {
        Map<String, Object> existing = aiStorageDAO.getAnomalyAlertById(alertId);
        if (existing == null) {
            throw new IllegalArgumentException("Anomaly alert not found: " + alertId);
        }
        if (reviewStatus == null || reviewStatus.isBlank()) {
            throw new IllegalArgumentException("reviewStatus is required.");
        }
        String normalized = reviewStatus.trim().toUpperCase();
        if (!List.of("ACKNOWLEDGED", "APPROVED", "REJECTED", "DISMISSED", "PENDING_REVIEW").contains(normalized)) {
            throw new IllegalArgumentException("Invalid anomaly reviewStatus: " + reviewStatus);
        }
        aiStorageDAO.updateAnomalyReview(alertId, coordinator.getUserId(), normalized, reviewNotes);
        return aiStorageDAO.getAnomalyAlertById(alertId);
    }

    // -------------------------------------------------------------------------
    // Feature B: Consumption Prediction
    // -------------------------------------------------------------------------

    public Map<String, Object> predictConsumption(
            User caller, Long requestedUserId, Long installationId, Integer targetMonth, Integer targetYear, boolean forceRefresh) {
        long targetUserId = resolveTargetUserId(caller, requestedUserId);
        if (installationId != null) {
            verifyInstallationOwnership(caller, installationId);
        }

        LocalDate nextMonth = LocalDate.now().plusMonths(1);
        int month = targetMonth != null ? targetMonth : nextMonth.getMonthValue();
        int year = targetYear != null ? targetYear : nextMonth.getYear();

        List<Map<String, Object>> approvedHistory = aiStorageDAO.getApprovedMonthlyHistoryForUser(
                targetUserId, installationId, null);

        List<Double> histConsumption = new ArrayList<>();
        Double prevYearSameMonth = null;
        for (Map<String, Object> row : approvedHistory) {
            int rowYear = ((Number) row.get("yr")).intValue();
            int rowMonth = ((Number) row.get("mo")).intValue();
            Double c = toNullableDouble(row.get("consumption_kwh"));
            if (c != null) {
                histConsumption.add(c);
                if (rowYear == (year - 1) && rowMonth == month) {
                    prevYearSameMonth = c;
                }
            }
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("targetMonth", month);
        out.put("targetYear", year);
        out.put("predictionPeriod", String.format("%04d-%02d", year, month));
        out.put("approvedHistoryMonths", histConsumption.size());
        out.put("historicalSeries", approvedHistory);

        if (!forceRefresh) {
            Map<String, Object> cached = aiStorageDAO.getLatestPredictionForPeriod(
                    targetUserId, installationId, "CONSUMPTION", year, month);
            if (cached != null) {
                out.put("mlAvailable", true);
                out.put("cached", true);
                out.put("predictedConsumptionKwh", toNullableDouble(cached.get("predicted_kwh")));
                out.put("lowerBoundKwh", toNullableDouble(cached.get("lower_bound_kwh")));
                out.put("upperBoundKwh", toNullableDouble(cached.get("upper_bound_kwh")));
                out.put("modelVersion", cached.get("model_version"));
                out.put("modelMode", cached.get("model_mode"));
                out.put("fallbackUsed", Boolean.TRUE.equals(cached.get("fallback_used"))
                        || Integer.valueOf(1).equals(cached.get("fallback_used")));
                out.put("explanation", cached.get("explanation"));
                return out;
            }
        }

        try {
            ConsumptionPredictRequest req = new ConsumptionPredictRequest(
                    month, year, histConsumption, prevYearSameMonth);
            ConsumptionPredictResponse resp = mlServiceClient.predictConsumption(req);

            aiStorageDAO.savePredictionLog(
                    targetUserId,
                    installationId,
                    null,
                    "CONSUMPTION",
                    year,
                    month,
                    resp.predictedConsumptionKwh(),
                    resp.lowerBoundKwh(),
                    resp.upperBoundKwh(),
                    resp.modelVersion(),
                    resp.modelMode(),
                    resp.fallbackUsed(),
                    null,
                    resp.explanation()
            );

            out.put("mlAvailable", true);
            out.put("cached", false);
            out.put("predictedConsumptionKwh", resp.predictedConsumptionKwh());
            out.put("lowerBoundKwh", resp.lowerBoundKwh());
            out.put("upperBoundKwh", resp.upperBoundKwh());
            out.put("modelVersion", resp.modelVersion());
            out.put("modelMode", resp.modelMode());
            out.put("fallbackUsed", resp.fallbackUsed());
            out.put("inputHistoryMonths", resp.inputHistoryMonths());
            out.put("explanation", resp.explanation());
        } catch (MlServiceUnavailableException ex) {
            log.warn("Consumption prediction unavailable: {}", ex.getMessage());
            out.put("mlAvailable", false);
            out.put("predictedConsumptionKwh", null);
            out.put("explanation", "Python ML service is currently unavailable.");
        }
        return out;
    }

    // -------------------------------------------------------------------------
    // Feature C: Solar Generation Prediction
    // -------------------------------------------------------------------------

    public Map<String, Object> predictGeneration(
            User caller,
            Long installationId,
            Integer targetMonth,
            Integer targetYear,
            Double dailyIrradiationKwhM2,
            Double ambientTempMeanC,
            Double ambientTempMaxC,
            Double moduleTempMeanC,
            Double daylightHours,
            String weatherSource,
            boolean forceRefresh) {

        Installation installation = null;
        if (installationId != null) {
            installation = verifyInstallationOwnership(caller, installationId);
        } else {
            List<Installation> userInstallations = installationDAO.getInstallationsByUser(caller.getUserId());
            if (!userInstallations.isEmpty()) {
                installation = userInstallations.get(0);
            }
        }

        LocalDate nextMonth = LocalDate.now().plusMonths(1);
        int month = targetMonth != null ? targetMonth : nextMonth.getMonthValue();
        int year = targetYear != null ? targetYear : nextMonth.getYear();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("targetMonth", month);
        out.put("targetYear", year);
        out.put("predictionPeriod", String.format("%04d-%02d", year, month));

        if (installation == null) {
            out.put("applicable", false);
            out.put("mlAvailable", true);
            out.put("predictedGenerationKwh", null);
            out.put("explanation", "No solar installation found for this account. Generation forecasts apply to Prosumers with registered solar capacity.");
            return out;
        }

        out.put("applicable", true);
        out.put("installationId", installation.getInstallationId());
        out.put("installationName", installation.getInstallationName());
        out.put("installationCapacityKw", installation.getCapacityKw());

        List<Map<String, Object>> approvedHistory = aiStorageDAO.getApprovedMonthlyHistoryForUser(
                installation.getUserId(), installation.getInstallationId(), null);
        out.put("historicalSeries", approvedHistory);

        boolean hasWeatherInput = dailyIrradiationKwhM2 != null || ambientTempMeanC != null
                || ambientTempMaxC != null || moduleTempMeanC != null || daylightHours != null;

        if (!forceRefresh && !hasWeatherInput) {
            Map<String, Object> cached = aiStorageDAO.getLatestPredictionForPeriod(
                    installation.getUserId(), installation.getInstallationId(), "GENERATION", year, month);
            if (cached != null) {
                out.put("mlAvailable", true);
                out.put("cached", true);
                out.put("predictedGenerationKwh", toNullableDouble(cached.get("predicted_kwh")));
                out.put("lowerBoundKwh", toNullableDouble(cached.get("lower_bound_kwh")));
                out.put("upperBoundKwh", toNullableDouble(cached.get("upper_bound_kwh")));
                out.put("modelVersion", cached.get("model_version"));
                out.put("modelMode", cached.get("model_mode"));
                out.put("fallbackUsed", Boolean.TRUE.equals(cached.get("fallback_used"))
                        || Integer.valueOf(1).equals(cached.get("fallback_used")));
                out.put("weatherSource", cached.get("weather_source"));
                out.put("explanation", cached.get("explanation"));
                return out;
            }
        }

        try {
            Double effAmbientMean = ambientTempMeanC;
            Double effAmbientMax = ambientTempMaxC;
            Double effDaylight = daylightHours;
            String effWeatherSource = weatherSource;

            if (!hasWeatherInput && weatherService != null && weatherService.isConfigured()) {
                WeatherService.WeatherContext liveWeather = weatherService.fetchWeatherContext(installation.getLocation());
                if (liveWeather.available()) {
                    effAmbientMean = liveWeather.ambientTempMeanC();
                    effAmbientMax = liveWeather.ambientTempMaxC();
                    effDaylight = liveWeather.daylightHours();
                    effWeatherSource = liveWeather.weatherSource();
                }
            }

            GenerationPredictRequest req = new GenerationPredictRequest(
                    month,
                    year,
                    installation.getCapacityKw(),
                    dailyIrradiationKwhM2,
                    effAmbientMean,
                    effAmbientMax,
                    moduleTempMeanC,
                    effDaylight,
                    effWeatherSource != null && !effWeatherSource.isBlank() ? effWeatherSource : "not_provided"
            );
            GenerationPredictResponse resp = mlServiceClient.predictGeneration(req);

            aiStorageDAO.savePredictionLog(
                    installation.getUserId(),
                    installation.getInstallationId(),
                    installation.getCommunityId(),
                    "GENERATION",
                    year,
                    month,
                    resp.predictedGenerationKwh(),
                    resp.lowerBoundKwh(),
                    resp.upperBoundKwh(),
                    resp.modelVersion(),
                    resp.modelMode(),
                    resp.fallbackUsed(),
                    resp.weatherSource(),
                    resp.explanation()
            );

            out.put("mlAvailable", true);
            out.put("cached", false);
            out.put("predictedGenerationKwh", resp.predictedGenerationKwh());
            out.put("predictedDailyKwh", resp.predictedDailyKwh());
            out.put("lowerBoundKwh", resp.lowerBoundKwh());
            out.put("upperBoundKwh", resp.upperBoundKwh());
            out.put("modelVersion", resp.modelVersion());
            out.put("modelMode", resp.modelMode());
            out.put("fallbackUsed", resp.fallbackUsed());
            out.put("weatherSource", resp.weatherSource());
            out.put("explanation", resp.explanation());
        } catch (MlServiceUnavailableException ex) {
            log.warn("Generation prediction unavailable: {}", ex.getMessage());
            out.put("mlAvailable", false);
            out.put("predictedGenerationKwh", null);
            out.put("explanation", "Python ML service is currently unavailable.");
        }
        return out;
    }

    // -------------------------------------------------------------------------
    // Feature D: Hybrid Energy-Saving Recommendations
    // -------------------------------------------------------------------------

    public Map<String, Object> generateRecommendations(
            User caller, Long requestedUserId, Long installationId, Integer targetMonth, Integer targetYear) {
        long targetUserId = resolveTargetUserId(caller, requestedUserId);
        Installation installation = null;
        if (installationId != null) {
            installation = verifyInstallationOwnership(caller, installationId);
        } else {
            List<Installation> list = installationDAO.getInstallationsByUser(targetUserId);
            if (!list.isEmpty()) {
                installation = list.get(0);
            }
        }

        LocalDate nextMonth = LocalDate.now().plusMonths(1);
        int month = targetMonth != null ? targetMonth : nextMonth.getMonthValue();
        int year = targetYear != null ? targetYear : nextMonth.getYear();
        String period = String.format("%04d-%02d", year, month);

        Map<String, Object> consPred = predictConsumption(caller, targetUserId, installationId, month, year, false);
        Map<String, Object> genPred = installation != null
                ? predictGeneration(caller, installation.getInstallationId(), month, year, null, null, null, null, null, null, false)
                : Collections.emptyMap();

        List<Map<String, Object>> history = aiStorageDAO.getApprovedMonthlyHistoryForUser(
                targetUserId, installation != null ? installation.getInstallationId() : null, null);

        List<Double> histCons = new ArrayList<>();
        List<Double> histGen = new ArrayList<>();
        Double latestCons = null;
        Double latestGen = null;
        for (Map<String, Object> row : history) {
            Double c = toNullableDouble(row.get("consumption_kwh"));
            Double g = toNullableDouble(row.get("generation_kwh"));
            if (c != null) {
                histCons.add(c);
                latestCons = c;
            }
            if (g != null && installation != null) {
                histGen.add(g);
                latestGen = g;
            }
        }

        List<Map<String, Object>> userAlerts = aiStorageDAO.getAnomalyAlertsForUser(targetUserId);
        boolean anomalyDetected = false;
        Double anomalyScore = null;
        String anomalyExplanation = null;
        if (!userAlerts.isEmpty()) {
            Map<String, Object> latestAlert = userAlerts.get(0);
            anomalyDetected = Integer.valueOf(1).equals(latestAlert.get("anomaly_detected"))
                    || Boolean.TRUE.equals(latestAlert.get("anomaly_detected"));
            anomalyScore = toNullableDouble(latestAlert.get("anomaly_score"));
            Object expObj = latestAlert.get("explanation");
            anomalyExplanation = expObj != null ? expObj.toString() : null;
        }

        Double predConsKwh = toNullableDouble(consPred.get("predictedConsumptionKwh"));
        Double predGenKwh = toNullableDouble(genPred.get("predictedGenerationKwh"));

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("predictionPeriod", period);

        try {
            RecommendationsRequest req = new RecommendationsRequest(
                    period,
                    predConsKwh,
                    predGenKwh,
                    latestCons,
                    latestGen,
                    histCons,
                    histGen,
                    installation != null ? installation.getCapacityKw() : null,
                    anomalyDetected,
                    anomalyScore,
                    anomalyExplanation,
                    null
            );

            RecommendationsResponse resp = mlServiceClient.generateRecommendations(req);
            List<Map<String, Object>> toStore = new ArrayList<>();
            if (resp.recommendations() != null) {
                for (RecommendationItem item : resp.recommendations()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("type", item.type());
                    row.put("priority", item.priority());
                    row.put("title", item.title());
                    row.put("explanation", item.explanation());
                    row.put("suggestedAction", item.suggestedAction());
                    row.put("evidenceBasis", item.evidenceBasis());
                    row.put("supportingMetricsJson", toJsonSafe(item.supportingMetrics()));
                    toStore.add(row);
                }
            }

            aiStorageDAO.replaceActiveRecommendationsForPeriod(
                    targetUserId,
                    installation != null ? installation.getInstallationId() : null,
                    installation != null ? installation.getCommunityId() : null,
                    period,
                    toStore,
                    resp.disclaimer()
            );

            out.put("mlAvailable", true);
            out.put("rulesVersion", resp.rulesVersion());
            out.put("disclaimer", resp.disclaimer());
            out.put("recommendations", aiStorageDAO.getRecommendationsForUser(targetUserId, false));
        } catch (MlServiceUnavailableException ex) {
            log.warn("Recommendations service unavailable: {}", ex.getMessage());
            out.put("mlAvailable", false);
            out.put("recommendations", aiStorageDAO.getRecommendationsForUser(targetUserId, false));
            out.put("error", "Python ML service is currently unavailable; showing previously saved recommendations.");
        }
        return out;
    }

    public List<Map<String, Object>> getRecommendations(User caller, boolean includeDismissed) {
        return aiStorageDAO.getRecommendationsForUser(caller.getUserId(), includeDismissed);
    }

    public Map<String, Object> dismissRecommendation(User caller, long recommendationId) {
        Map<String, Object> rec = aiStorageDAO.getRecommendationById(recommendationId);
        if (rec == null) {
            throw new IllegalArgumentException("Recommendation not found: " + recommendationId);
        }
        long ownerId = ((Number) rec.get("user_id")).longValue();
        if (ownerId != caller.getUserId() && !"COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            throw new SecurityException("You are not authorized to dismiss this recommendation.");
        }
        aiStorageDAO.dismissRecommendation(recommendationId);
        return aiStorageDAO.getRecommendationById(recommendationId);
    }

    // -------------------------------------------------------------------------
    // Unified AI Dashboard Overview
    // -------------------------------------------------------------------------

    public Map<String, Object> getDashboard(
            User caller, Long communityId, Integer targetMonth, Integer targetYear, boolean refresh) {
        LocalDate nextMonth = LocalDate.now().plusMonths(1);
        int month = targetMonth != null ? targetMonth : nextMonth.getMonthValue();
        int year = targetYear != null ? targetYear : nextMonth.getYear();

        Map<String, Object> dashboard = new LinkedHashMap<>();
        dashboard.put("role", caller.getRole());
        dashboard.put("userId", caller.getUserId());
        dashboard.put("predictionPeriod", String.format("%04d-%02d", year, month));

        Map<String, Object> modelStatus = getModelsStatus(caller);
        dashboard.put("modelStatus", modelStatus);

        Map<String, Object> consumption = predictConsumption(caller, caller.getUserId(), null, month, year, refresh);
        dashboard.put("consumptionPrediction", consumption);

        Map<String, Object> generation = predictGeneration(
                caller, null, month, year, null, null, null, null, null, null, refresh);
        dashboard.put("generationPrediction", generation);

        List<Map<String, Object>> anomalies = getAnomalies(caller, communityId);
        dashboard.put("anomalies", anomalies);

        List<Map<String, Object>> recs = aiStorageDAO.getRecommendationsForUser(caller.getUserId(), false);
        if (recs.isEmpty() || refresh) {
            Map<String, Object> generated = generateRecommendations(caller, caller.getUserId(), null, month, year);
            dashboard.put("recommendations", generated.get("recommendations"));
            dashboard.put("recommendationsDisclaimer", generated.get("disclaimer"));
        } else {
            dashboard.put("recommendations", recs);
            dashboard.put("recommendationsDisclaimer", recs.get(0).get("disclaimer"));
        }

        if ("COORDINATOR".equalsIgnoreCase(caller.getRole())) {
            Long effectiveCommunityId = communityId;
            if (effectiveCommunityId == null) {
                List<Community> communities = communityDAO.getAllCommunities();
                if (!communities.isEmpty()) {
                    effectiveCommunityId = communities.get(0).getCommunityId();
                }
            }
            if (effectiveCommunityId != null) {
                Map<String, Object> communityInsights = new LinkedHashMap<>();
                communityInsights.put("communityId", effectiveCommunityId);
                communityInsights.put("approvedMonthlySeries",
                        aiStorageDAO.getApprovedMonthlyHistoryForCommunity(effectiveCommunityId));
                communityInsights.put("totalCapacityKw",
                        aiStorageDAO.getCommunityTotalCapacityKw(effectiveCommunityId));
                long pendingReviewCount = anomalies.stream()
                        .filter(a -> "PENDING_REVIEW".equalsIgnoreCase(String.valueOf(a.get("review_status"))))
                        .count();
                communityInsights.put("pendingAnomalyReviews", pendingReviewCount);
                dashboard.put("communityInsights", communityInsights);
            }
        }

        return dashboard;
    }

    // -------------------------------------------------------------------------
    // Utility Helpers
    // -------------------------------------------------------------------------

    private Double toNullableDouble(Object val) {
        if (val == null) {
            return null;
        }
        if (val instanceof BigDecimal bd) {
            return bd.doubleValue();
        }
        if (val instanceof Number num) {
            return num.doubleValue();
        }
        return Double.parseDouble(val.toString());
    }

    private String toJsonSafe(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception ex) {
            return null;
        }
    }
}
