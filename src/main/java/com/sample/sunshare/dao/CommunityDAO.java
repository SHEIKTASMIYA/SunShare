
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.Community;

@Repository
public class CommunityDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all communities
    public List<Community> getAllCommunities() {
        String sql = "SELECT * FROM communities ORDER BY community_id DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Community.class));
    }

    // Get community by ID
    public Community getCommunityById(long id) {
        String sql = "SELECT * FROM communities WHERE community_id = ?";

        List<Community> list = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(Community.class), id);

        return list.isEmpty() ? null : list.get(0);
    }

    // Create community
    public int addCommunity(Community community) {
        String sql = "INSERT INTO communities "
                + "(community_name, description, address, city, state, "
                + "postal_code, coordinator_id) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                community.getCommunityName(),
                community.getDescription(),
                community.getAddress(),
                community.getCity(),
                community.getState(),
                community.getPostalCode(),
                community.getCoordinatorId());
    }

    // Update community
    public int updateCommunity(long id, Community community) {
        String sql = "UPDATE communities SET "
                + "community_name = ?, description = ?, address = ?, "
                + "city = ?, state = ?, postal_code = ?, coordinator_id = ? "
                + "WHERE community_id = ?";

        return jdbcTemplate.update(sql,
                community.getCommunityName(),
                community.getDescription(),
                community.getAddress(),
                community.getCity(),
                community.getState(),
                community.getPostalCode(),
                community.getCoordinatorId(),
                id);
    }

    // Delete community
    public int deleteCommunity(long id) {
        String sql = "DELETE FROM communities WHERE community_id = ?";
        return jdbcTemplate.update(sql, id);
    }
}
