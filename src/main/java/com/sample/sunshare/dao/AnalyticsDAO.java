
package com.sample.sunshare.dao;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AnalyticsDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // 1. Community energy summary
    public Map<String, Object> getCommunityEnergySummary(Long communityId) {

        String sql = """
            SELECT
                COUNT(DISTINCT user_id) AS total_readings,
                COALESCE(SUM(generation_kwh), 0) AS total_generation,
                COALESCE(SUM(consumption_kwh), 0) AS total_consumption,
                COALESCE(SUM(
                    GREATEST(generation_kwh - consumption_kwh, 0)
                ), 0) AS total_surplus,
                COALESCE(SUM(grid_import_kwh), 0) AS total_grid_import,
                COALESCE(SUM(grid_export_kwh), 0) AS total_grid_export
            FROM energy_readings
            WHERE community_id = ?
              AND status = 'APPROVED'
            """;

        return jdbcTemplate.queryForMap(sql, communityId);
    }

    // 2. User-wise energy summary
    public Map<String, Object> getUserEnergySummary(Long userId) {

        String sql = """
            SELECT
                u.user_id,
                u.full_name,
                COALESCE(SUM(er.generation_kwh), 0) AS total_generation,
                COALESCE(SUM(er.consumption_kwh), 0) AS total_consumption,
                COALESCE(SUM(er.grid_import_kwh), 0) AS total_grid_import,
                COALESCE(SUM(er.grid_export_kwh), 0) AS total_grid_export,
                COUNT(er.reading_id) AS approved_readings
            FROM users u
            LEFT JOIN energy_readings er
                ON u.user_id = er.user_id
                AND er.status = 'APPROVED'
            WHERE u.user_id = ?
            GROUP BY u.user_id, u.full_name
            """;

        return jdbcTemplate.queryForMap(sql, userId);
    }

    // 3. Monthly energy summary
    public List<Map<String, Object>> getMonthlyEnergySummary(
            Long communityId) {

        String sql = """
            SELECT
                DATE_FORMAT(period_start, '%Y-%m') AS month,
                COALESCE(SUM(generation_kwh), 0) AS total_generation,
                COALESCE(SUM(consumption_kwh), 0) AS total_consumption,
                COALESCE(SUM(grid_import_kwh), 0) AS total_grid_import,
                COALESCE(SUM(grid_export_kwh), 0) AS total_grid_export
            FROM energy_readings
            WHERE community_id = ?
              AND status = 'APPROVED'
            GROUP BY DATE_FORMAT(period_start, '%Y-%m')
            ORDER BY month
            """;

        return jdbcTemplate.queryForList(sql, communityId);
    }

    // 4. Environmental impact / CO2 savings
    public Map<String, Object> getEnvironmentalImpact(
            Long communityId) {

        String sql = """
            SELECT
                COALESCE(SUM(er.generation_kwh), 0)
                    AS total_renewable_generation,
                COALESCE(SUM(
                    er.generation_kwh *
                    COALESCE((
                        SELECT ef.factor_value
                        FROM emission_factors ef
                        WHERE ef.region = c.state
                          AND ef.effective_from <= er.period_end
                          AND (
                              ef.effective_to IS NULL
                              OR ef.effective_to >= er.period_end
                          )
                        ORDER BY ef.effective_from DESC
                        LIMIT 1
                    ), 0)
                ), 0) AS estimated_co2_avoided_kg
            FROM energy_readings er
            JOIN communities c
                ON er.community_id = c.community_id
            WHERE er.community_id = ?
              AND er.status = 'APPROVED'
            """;

        return jdbcTemplate.queryForMap(sql, communityId);
    }

    // 5. Community dashboard summary
    public Map<String, Object> getCommunityDashboard(Long communityId) {

        String sql = """
            SELECT
                (SELECT COUNT(*)
                 FROM community_members
                 WHERE community_id = ?
                   AND membership_status = 'ACTIVE')
                    AS total_members,

                (SELECT COUNT(*)
                 FROM installations
                 WHERE community_id = ?
                   AND installation_status = 'ACTIVE')
                    AS active_installations,

                (SELECT COUNT(*)
                 FROM energy_readings
                 WHERE community_id = ?
                   AND status = 'PENDING')
                    AS pending_readings,

                (SELECT COUNT(*)
                 FROM community_posts
                 WHERE community_id = ?
                   AND post_status = 'PENDING')
                    AS pending_posts
            """;

        return jdbcTemplate.queryForMap(
            sql,
            communityId,
            communityId,
            communityId,
            communityId
        );
    }
}
