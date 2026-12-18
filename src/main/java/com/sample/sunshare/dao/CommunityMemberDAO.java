package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.CommunityMember;

@Repository
public class CommunityMemberDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all memberships
    public List<CommunityMember> getAllMembers() {
        String sql = "SELECT * FROM community_members ORDER BY membership_id DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityMember.class));
    }

    // Get membership by ID
    public CommunityMember getMemberById(long id) {
        String sql = "SELECT * FROM community_members WHERE membership_id = ?";

        List<CommunityMember> list = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityMember.class), id);

        return list.isEmpty() ? null : list.get(0);
    }

    // Get members of a community
    public List<CommunityMember> getMembersByCommunity(long communityId) {
        String sql = "SELECT * FROM community_members WHERE community_id = ?";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityMember.class), communityId);
    }

    // Get communities joined by a user
    public List<CommunityMember> getMembersByUser(long userId) {
        String sql = "SELECT * FROM community_members WHERE user_id = ?";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(CommunityMember.class), userId);
    }

    // Join a community
    public int addMember(CommunityMember member) {
        String sql = "INSERT INTO community_members "
                + "(community_id, user_id, membership_status) "
                + "VALUES (?, ?, ?)";

        return jdbcTemplate.update(sql,
                member.getCommunityId(),
                member.getUserId(),
                member.getMembershipStatus());
    }

    // Update membership status
    public int updateMembershipStatus(long id, String status) {
        String sql = "UPDATE community_members "
                + "SET membership_status = ? WHERE membership_id = ?";

        return jdbcTemplate.update(sql, status, id);
    }

    // Remove membership
    public int deleteMember(long id) {
        String sql = "DELETE FROM community_members WHERE membership_id = ?";

        return jdbcTemplate.update(sql, id);
    }
}
