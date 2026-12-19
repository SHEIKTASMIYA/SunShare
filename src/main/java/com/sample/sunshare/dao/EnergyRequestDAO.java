
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EnergyRequest;

@Repository
public class EnergyRequestDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all energy requests
    public List<EnergyRequest> getAllRequests() {

        String sql = "SELECT * FROM energy_requests";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyRequest.class));
    }

    // Get request by ID
    public EnergyRequest getRequestById(long requestId) {

        String sql = "SELECT * FROM energy_requests "
                   + "WHERE request_id = ?";

        List<EnergyRequest> requests = jdbcTemplate.query(
                sql,
                BeanPropertyRowMapper.newInstance(EnergyRequest.class),
                requestId);

        return requests.isEmpty() ? null : requests.get(0);
    }

    // Get requests by user
    public List<EnergyRequest> getRequestsByUser(long userId) {

        String sql = "SELECT * FROM energy_requests "
                   + "WHERE user_id = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyRequest.class),
                userId);
    }

    // Get requests by community
    public List<EnergyRequest> getRequestsByCommunity(long communityId) {

        String sql = "SELECT * FROM energy_requests "
                   + "WHERE community_id = ? "
                   + "AND status = 'PENDING'";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyRequest.class),
                communityId);
    }

    // Insert energy request
    public int addRequest(EnergyRequest request) {

        String sql = "INSERT INTO energy_requests "
                   + "(user_id, community_id, requested_kwh, "
                   + "price_per_kwh, request_date, required_until, status) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                request.getUserId(),
                request.getCommunityId(),
                request.getRequestedKwh(),
                request.getPricePerKwh(),
                request.getRequestDate(),
                request.getRequiredUntil(),
                "PENDING");
    }

    // Update request status
    public int updateRequestStatus(long requestId, String status) {

        String sql = "UPDATE energy_requests "
                   + "SET status = ? "
                   + "WHERE request_id = ?";

        return jdbcTemplate.update(sql, status, requestId);
    }

    // Check duplicate active (PENDING/APPROVED) request for same user, community, and date
    public boolean existsActiveRequest(long userId, long communityId, java.sql.Date requestDate) {
        String sql = "SELECT COUNT(*) FROM energy_requests "
                + "WHERE user_id = ? AND community_id = ? AND request_date = ? "
                + "AND status IN ('PENDING', 'APPROVED')";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, userId, communityId, requestDate);
        return count != null && count > 0;
    }
}

