
package com.sample.sunshare.dao;

import java.sql.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EnergyReading;

@Repository
public class EnergyReadingDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all energy readings
    public List<EnergyReading> getAllReadings() {

        String sql = "SELECT * FROM energy_readings";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyReading.class));
    }

    // Get reading by ID
    public EnergyReading getReadingById(long id) {

        String sql = "SELECT * FROM energy_readings WHERE reading_id = ?";

        List<EnergyReading> readings = jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyReading.class),
                id);

        return readings.isEmpty() ? null : readings.get(0);
    }

    // Get readings by user ID
    public List<EnergyReading> getReadingsByUser(long userId) {

        String sql = "SELECT * FROM energy_readings WHERE user_id = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyReading.class),
                userId);
    }

    // Submit energy reading
    public int addReading(EnergyReading reading) {

        String sql = "INSERT INTO energy_readings "
                + "(user_id, installation_id, community_id, "
                + "reading_source, period_start, period_end, "
                + "generation_kwh, consumption_kwh, "
                + "grid_import_kwh, grid_export_kwh, "
                + "self_consumption_kwh) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                reading.getUserId(),
                reading.getInstallationId(),
                reading.getCommunityId(),
                reading.getReadingSource(),
                Date.valueOf(reading.getPeriodStart()),
                Date.valueOf(reading.getPeriodEnd()),
                reading.getGenerationKwh(),
                reading.getConsumptionKwh(),
                reading.getGridImportKwh(),
                reading.getGridExportKwh(),
                reading.getSelfConsumptionKwh());
    }

    // Get all pending energy readings
    public List<EnergyReading> getPendingReadings() {

        String sql = "SELECT * FROM energy_readings WHERE status = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyReading.class),
                "PENDING");
    }

    // Approve an energy reading
    public int approveReading(long readingId) {

        String sql = "UPDATE energy_readings "
                   + "SET status = 'APPROVED' "
                   + "WHERE reading_id = ? AND status = 'PENDING'";

        return jdbcTemplate.update(sql, readingId);
    }

    // Reject an energy reading
    public int rejectReading(long readingId) {

        String sql = "UPDATE energy_readings "
                   + "SET status = 'REJECTED' "
                   + "WHERE reading_id = ? AND status = 'PENDING'";

        return jdbcTemplate.update(sql, readingId);
    }

}

