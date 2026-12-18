
package com.sample.sunshare.dao;

import java.sql.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.Installation;

@Repository
public class InstallationDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all installations
    public List<Installation> getAllInstallations() {
        String sql = "SELECT * FROM installations";
        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Installation.class));
    }

    // Get installation by ID
    public Installation getInstallationById(long id) {
        String sql = "SELECT * FROM installations WHERE installation_id = ?";

        List<Installation> installations = jdbcTemplate.query(
                sql,
                new BeanPropertyRowMapper<>(Installation.class),
                id);

        return installations.isEmpty() ? null : installations.get(0);
    }

    // Get installations by user ID
    public List<Installation> getInstallationsByUser(long userId) {
        String sql = "SELECT * FROM installations WHERE user_id = ?";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Installation.class),
                userId);
    }

    // Get installations by community ID
    public List<Installation> getInstallationsByCommunity(long communityId) {
        String sql = "SELECT * FROM installations WHERE community_id = ?";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Installation.class),
                communityId);
    }

    // Add installation
    public int addInstallation(Installation installation) {
        String sql = "INSERT INTO installations "
                + "(user_id, community_id, installation_name, "
                + "installation_type, capacity_kw, location, "
                + "commissioning_date) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                installation.getUserId(),
                installation.getCommunityId(),
                installation.getInstallationName(),
                installation.getInstallationType(),
                installation.getCapacityKw(),
                installation.getLocation(),
                installation.getCommissioningDate());
    }

    // Update installation
    public int updateInstallation(Installation installation) {
        String sql = "UPDATE installations SET "
                + "installation_name = ?, "
                + "installation_type = ?, "
                + "capacity_kw = ?, "
                + "location = ?, "
                + "commissioning_date = ?, "
                + "installation_status = ? "
                + "WHERE installation_id = ?";

        return jdbcTemplate.update(sql,
                installation.getInstallationName(),
                installation.getInstallationType(),
                installation.getCapacityKw(),
                installation.getLocation(),
                installation.getCommissioningDate(),
                installation.getInstallationStatus(),
                installation.getInstallationId());
    }

    // Delete installation
    public int deleteInstallation(long id) {
        String sql = "DELETE FROM installations WHERE installation_id = ?";
        return jdbcTemplate.update(sql, id);
    }
}
