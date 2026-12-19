package com.sample.sunshare.dao;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.util.List;
import java.util.Map;

/**
 * JDBC repository for AI/ML persistence tables (ai_anomaly_alerts, ai_prediction_logs,
 * ai_recommendations) and approved historical monthly aggregations from energy_readings.
 */
@Repository
public class AiStorageDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private volatile boolean tablesInitialized = false;

    public void ensureTablesExist() {
        if (tablesInitialized) {
            return;
        }
        synchronized (this) {
            if (tablesInitialized) {
                return;
            }
            jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS ai_anomaly_alerts ("
                    + "alert_id BIGINT NOT NULL AUTO_INCREMENT, "
                    + "reading_id BIGINT NOT NULL, "
                    + "user_id BIGINT NOT NULL, "
                    + "installation_id BIGINT DEFAULT NULL, "
                    + "community_id BIGINT NOT NULL, "
                    + "anomaly_detected TINYINT(1) NOT NULL DEFAULT 0, "
                    + "anomaly_score DECIMAL(8,4) DEFAULT NULL, "
                    + "score_direction VARCHAR(64) DEFAULT 'higher_means_more_anomalous', "
                    + "model_version VARCHAR(40) DEFAULT NULL, "
                    + "model_mode VARCHAR(64) DEFAULT NULL, "
                    + "requires_review TINYINT(1) NOT NULL DEFAULT 0, "
                    + "flags_json TEXT, "
                    + "explanation TEXT, "
                    + "review_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW', "
                    + "reviewed_by BIGINT DEFAULT NULL, "
                    + "review_notes TEXT, "
                    + "reviewed_at DATETIME DEFAULT NULL, "
                    + "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, "
                    + "updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, "
                    + "PRIMARY KEY (alert_id), "
                    + "UNIQUE KEY uq_ai_anomaly_reading_id (reading_id), "
                    + "KEY idx_ai_anomaly_user (user_id), "
                    + "KEY idx_ai_anomaly_community (community_id), "
                    + "KEY idx_ai_anomaly_status (review_status)"
                    + ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci"
            );

            jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS ai_prediction_logs ("
                    + "prediction_id BIGINT NOT NULL AUTO_INCREMENT, "
                    + "user_id BIGINT NOT NULL, "
                    + "installation_id BIGINT DEFAULT NULL, "
                    + "community_id BIGINT DEFAULT NULL, "
                    + "prediction_type VARCHAR(30) NOT NULL, "
                    + "target_year INT NOT NULL, "
                    + "target_month INT NOT NULL, "
                    + "predicted_kwh DECIMAL(12,2) DEFAULT NULL, "
                    + "lower_bound_kwh DECIMAL(12,2) DEFAULT NULL, "
                    + "upper_bound_kwh DECIMAL(12,2) DEFAULT NULL, "
                    + "model_version VARCHAR(40) DEFAULT NULL, "
                    + "model_mode VARCHAR(64) DEFAULT NULL, "
                    + "fallback_used TINYINT(1) NOT NULL DEFAULT 0, "
                    + "weather_source VARCHAR(80) DEFAULT NULL, "
                    + "explanation TEXT, "
                    + "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, "
                    + "PRIMARY KEY (prediction_id), "
                    + "KEY idx_ai_pred_user_type_period (user_id, prediction_type, target_year, target_month), "
                    + "KEY idx_ai_pred_inst (installation_id)"
                    + ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci"
            );

            jdbcTemplate.execute(
                    "CREATE TABLE IF NOT EXISTS ai_recommendations ("
                    + "recommendation_id BIGINT NOT NULL AUTO_INCREMENT, "
                    + "user_id BIGINT NOT NULL, "
                    + "installation_id BIGINT DEFAULT NULL, "
                    + "community_id BIGINT DEFAULT NULL, "
                    + "prediction_period VARCHAR(16) NOT NULL, "
                    + "rec_type VARCHAR(64) NOT NULL, "
                    + "priority VARCHAR(20) NOT NULL, "
                    + "title VARCHAR(255) NOT NULL, "
                    + "explanation TEXT NOT NULL, "
                    + "suggested_action TEXT, "
                    + "evidence_basis VARCHAR(255) DEFAULT NULL, "
                    + "supporting_metrics_json TEXT, "
                    + "disclaimer TEXT, "
                    + "status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', "
                    + "dismissed_at DATETIME DEFAULT NULL, "
                    + "created_at DATETIME DEFAULT CURRENT_TIMESTAMP, "
                    + "PRIMARY KEY (recommendation_id), "
                    + "KEY idx_ai_rec_user_status (user_id, status), "
                    + "KEY idx_ai_rec_community (community_id)"
                    + ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci"
            );

            tablesInitialized = true;
        }
    }

    /**
     * Returns chronological ascending APPROVED monthly readings for a user
     * (optionally filtered by installationId), excluding an optional readingId.
     * Preserves NULL consumption when no non-null approved consumption exists.
     */
    public List<Map<String, Object>> getApprovedMonthlyHistoryForUser(
            long userId, Long installationId, Long excludeReadingId) {

        StringBuilder sql = new StringBuilder(
                "SELECT YEAR(period_start) AS yr, MONTH(period_start) AS mo, "
                + "SUM(generation_kwh) AS generation_kwh, "
                + "CASE WHEN COUNT(consumption_kwh) = 0 THEN NULL ELSE SUM(consumption_kwh) END AS consumption_kwh "
                + "FROM energy_readings "
                + "WHERE user_id = ? AND status = 'APPROVED' "
        );

        java.util.ArrayList<Object> params = new java.util.ArrayList<>();
        params.add(userId);

        if (installationId != null) {
            sql.append("AND installation_id = ? ");
            params.add(installationId);
        }
        if (excludeReadingId != null) {
            sql.append("AND reading_id <> ? ");
            params.add(excludeReadingId);
        }

        sql.append("GROUP BY YEAR(period_start), MONTH(period_start) "
                 + "ORDER BY YEAR(period_start) ASC, MONTH(period_start) ASC");

        return jdbcTemplate.queryForList(sql.toString(), params.toArray());
    }

    /**
     * Returns chronological ascending APPROVED monthly community aggregates.
     */
    public List<Map<String, Object>> getApprovedMonthlyHistoryForCommunity(long communityId) {
        String sql = "SELECT YEAR(period_start) AS yr, MONTH(period_start) AS mo, "
                + "SUM(generation_kwh) AS generation_kwh, "
                + "CASE WHEN COUNT(consumption_kwh) = 0 THEN NULL ELSE SUM(consumption_kwh) END AS consumption_kwh "
                + "FROM energy_readings "
                + "WHERE community_id = ? AND status = 'APPROVED' "
                + "GROUP BY YEAR(period_start), MONTH(period_start) "
                + "ORDER BY YEAR(period_start) ASC, MONTH(period_start) ASC";
        return jdbcTemplate.queryForList(sql, communityId);
    }

    public Double getCommunityTotalCapacityKw(long communityId) {
        String sql = "SELECT COALESCE(SUM(capacity_kw), 0) FROM installations "
                + "WHERE community_id = ? AND (installation_status IS NULL OR installation_status = 'ACTIVE')";
        Double val = jdbcTemplate.queryForObject(sql, Double.class, communityId);
        return val != null && val > 0 ? val : null;
    }

    public Long findLatestReadingId(long userId, String readingSource, java.time.LocalDate start, java.time.LocalDate end) {
        String sql = "SELECT reading_id FROM energy_readings "
                + "WHERE user_id = ? AND reading_source = ? AND period_start = ? AND period_end = ? "
                + "ORDER BY reading_id DESC LIMIT 1";
        List<Long> ids = jdbcTemplate.queryForList(sql, Long.class, userId, readingSource,
                java.sql.Date.valueOf(start), java.sql.Date.valueOf(end));
        return ids.isEmpty() ? null : ids.get(0);
    }

    public void upsertAnomalyAlert(
            long readingId,
            long userId,
            Long installationId,
            long communityId,
            boolean anomalyDetected,
            Double anomalyScore,
            String scoreDirection,
            String modelVersion,
            String modelMode,
            boolean requiresReview,
            String flagsJson,
            String explanation
    ) {
        ensureTablesExist();
        String sql = "INSERT INTO ai_anomaly_alerts "
                + "(reading_id, user_id, installation_id, community_id, anomaly_detected, anomaly_score, "
                + "score_direction, model_version, model_mode, requires_review, flags_json, explanation, review_status) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) "
                + "ON DUPLICATE KEY UPDATE "
                + "anomaly_detected = VALUES(anomaly_detected), "
                + "anomaly_score = VALUES(anomaly_score), "
                + "score_direction = VALUES(score_direction), "
                + "model_version = VALUES(model_version), "
                + "model_mode = VALUES(model_mode), "
                + "requires_review = VALUES(requires_review), "
                + "flags_json = VALUES(flags_json), "
                + "explanation = VALUES(explanation)";

        String initialReviewStatus = requiresReview ? "PENDING_REVIEW" : "NORMAL";
        jdbcTemplate.update(sql,
                readingId, userId, installationId, communityId,
                anomalyDetected ? 1 : 0,
                anomalyScore,
                scoreDirection,
                modelVersion,
                modelMode,
                requiresReview ? 1 : 0,
                flagsJson,
                explanation,
                initialReviewStatus
        );
    }

    public List<Map<String, Object>> getAnomalyAlertsForUser(long userId) {
        ensureTablesExist();
        String sql = "SELECT a.*, er.period_start, er.period_end, er.generation_kwh, er.consumption_kwh, "
                + "er.reading_source, er.status AS reading_status, u.full_name AS user_name "
                + "FROM ai_anomaly_alerts a "
                + "JOIN energy_readings er ON a.reading_id = er.reading_id "
                + "JOIN users u ON a.user_id = u.user_id "
                + "WHERE a.user_id = ? "
                + "ORDER BY a.updated_at DESC, a.alert_id DESC";
        return jdbcTemplate.queryForList(sql, userId);
    }

    public List<Map<String, Object>> getAllAnomalyAlerts(Long communityId) {
        ensureTablesExist();
        StringBuilder sql = new StringBuilder(
                "SELECT a.*, er.period_start, er.period_end, er.generation_kwh, er.consumption_kwh, "
                + "er.reading_source, er.status AS reading_status, u.full_name AS user_name "
                + "FROM ai_anomaly_alerts a "
                + "JOIN energy_readings er ON a.reading_id = er.reading_id "
                + "JOIN users u ON a.user_id = u.user_id "
        );
        if (communityId != null) {
            sql.append("WHERE a.community_id = ? ");
            sql.append("ORDER BY a.requires_review DESC, a.updated_at DESC, a.alert_id DESC");
            return jdbcTemplate.queryForList(sql.toString(), communityId);
        }
        sql.append("ORDER BY a.requires_review DESC, a.updated_at DESC, a.alert_id DESC");
        return jdbcTemplate.queryForList(sql.toString());
    }

    public Map<String, Object> getAnomalyAlertById(long alertId) {
        ensureTablesExist();
        String sql = "SELECT * FROM ai_anomaly_alerts WHERE alert_id = ?";
        List<Map<String, Object>> list = jdbcTemplate.queryForList(sql, alertId);
        return list.isEmpty() ? null : list.get(0);
    }

    public int updateAnomalyReview(long alertId, long coordinatorId, String reviewStatus, String reviewNotes) {
        ensureTablesExist();
        String sql = "UPDATE ai_anomaly_alerts "
                + "SET review_status = ?, reviewed_by = ?, review_notes = ?, reviewed_at = ? "
                + "WHERE alert_id = ?";
        return jdbcTemplate.update(sql, reviewStatus, coordinatorId, reviewNotes,
                new Timestamp(System.currentTimeMillis()), alertId);
    }

    public void savePredictionLog(
            long userId,
            Long installationId,
            Long communityId,
            String predictionType,
            int targetYear,
            int targetMonth,
            Double predictedKwh,
            Double lowerBoundKwh,
            Double upperBoundKwh,
            String modelVersion,
            String modelMode,
            boolean fallbackUsed,
            String weatherSource,
            String explanation
    ) {
        ensureTablesExist();
        String sql = "INSERT INTO ai_prediction_logs "
                + "(user_id, installation_id, community_id, prediction_type, target_year, target_month, "
                + "predicted_kwh, lower_bound_kwh, upper_bound_kwh, model_version, model_mode, "
                + "fallback_used, weather_source, explanation) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        jdbcTemplate.update(sql, userId, installationId, communityId, predictionType,
                targetYear, targetMonth, predictedKwh, lowerBoundKwh, upperBoundKwh,
                modelVersion, modelMode, fallbackUsed ? 1 : 0, weatherSource, explanation);
    }

    public List<Map<String, Object>> getPredictionLogs(long userId, String predictionType, int limit) {
        ensureTablesExist();
        String sql = "SELECT * FROM ai_prediction_logs "
                + "WHERE user_id = ? AND prediction_type = ? "
                + "ORDER BY created_at DESC, prediction_id DESC LIMIT ?";
        return jdbcTemplate.queryForList(sql, userId, predictionType, limit);
    }

    public Map<String, Object> getLatestPredictionForPeriod(
            long userId, Long installationId, String predictionType, int targetYear, int targetMonth) {
        ensureTablesExist();
        StringBuilder sql = new StringBuilder(
                "SELECT * FROM ai_prediction_logs "
                + "WHERE user_id = ? AND prediction_type = ? AND target_year = ? AND target_month = ? "
        );
        java.util.ArrayList<Object> params = new java.util.ArrayList<>();
        params.add(userId);
        params.add(predictionType);
        params.add(targetYear);
        params.add(targetMonth);
        if (installationId != null) {
            sql.append("AND installation_id = ? ");
            params.add(installationId);
        } else {
            sql.append("AND installation_id IS NULL ");
        }
        sql.append("ORDER BY created_at DESC, prediction_id DESC LIMIT 1");
        List<Map<String, Object>> list = jdbcTemplate.queryForList(sql.toString(), params.toArray());
        return list.isEmpty() ? null : list.get(0);
    }

    public void replaceActiveRecommendationsForPeriod(
            long userId,
            Long installationId,
            Long communityId,
            String predictionPeriod,
            List<Map<String, Object>> items,
            String disclaimer
    ) {
        ensureTablesExist();
        String deleteSql = "DELETE FROM ai_recommendations "
                + "WHERE user_id = ? AND prediction_period = ? AND status = 'ACTIVE'";
        jdbcTemplate.update(deleteSql, userId, predictionPeriod);

        String insertSql = "INSERT INTO ai_recommendations "
                + "(user_id, installation_id, community_id, prediction_period, rec_type, priority, "
                + "title, explanation, suggested_action, evidence_basis, supporting_metrics_json, disclaimer, status) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')";

        for (Map<String, Object> item : items) {
            jdbcTemplate.update(insertSql,
                    userId,
                    installationId,
                    communityId,
                    predictionPeriod,
                    item.get("type"),
                    item.get("priority"),
                    item.get("title"),
                    item.get("explanation"),
                    item.get("suggestedAction"),
                    item.get("evidenceBasis"),
                    item.get("supportingMetricsJson"),
                    disclaimer
            );
        }
    }

    public List<Map<String, Object>> getRecommendationsForUser(long userId, boolean includeDismissed) {
        ensureTablesExist();
        StringBuilder sql = new StringBuilder("SELECT * FROM ai_recommendations WHERE user_id = ? ");
        if (!includeDismissed) {
            sql.append("AND status = 'ACTIVE' ");
        }
        sql.append("ORDER BY FIELD(priority, 'HIGH', 'MEDIUM', 'LOW'), created_at DESC, recommendation_id DESC");
        return jdbcTemplate.queryForList(sql.toString(), userId);
    }

    public Map<String, Object> getRecommendationById(long recommendationId) {
        ensureTablesExist();
        String sql = "SELECT * FROM ai_recommendations WHERE recommendation_id = ?";
        List<Map<String, Object>> list = jdbcTemplate.queryForList(sql, recommendationId);
        return list.isEmpty() ? null : list.get(0);
    }

    public int dismissRecommendation(long recommendationId) {
        ensureTablesExist();
        String sql = "UPDATE ai_recommendations SET status = 'DISMISSED', dismissed_at = ? "
                + "WHERE recommendation_id = ?";
        return jdbcTemplate.update(sql, new Timestamp(System.currentTimeMillis()), recommendationId);
    }
}
