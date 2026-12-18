
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EnergyInitiativeParticipant;

@Repository
public class EnergyInitiativeParticipantDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public List<EnergyInitiativeParticipant> getAllParticipants() {
        String sql = "SELECT * FROM energy_initiative_participants "
                + "ORDER BY joined_at DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EnergyInitiativeParticipant.class));
    }

    public EnergyInitiativeParticipant getParticipantById(long id) {
        String sql = "SELECT * FROM energy_initiative_participants "
                + "WHERE participation_id = ?";

        List<EnergyInitiativeParticipant> participants = jdbcTemplate.query(
                sql,
                new BeanPropertyRowMapper<>(EnergyInitiativeParticipant.class),
                id);

        return participants.isEmpty() ? null : participants.get(0);
    }

    public List<EnergyInitiativeParticipant> getParticipantsByPost(long postId) {
        String sql = "SELECT * FROM energy_initiative_participants "
                + "WHERE post_id = ? ORDER BY joined_at DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EnergyInitiativeParticipant.class),
                postId);
    }

    public List<EnergyInitiativeParticipant> getParticipantsByUser(long userId) {
        String sql = "SELECT * FROM energy_initiative_participants "
                + "WHERE user_id = ? ORDER BY joined_at DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EnergyInitiativeParticipant.class),
                userId);
    }

    public int addParticipant(EnergyInitiativeParticipant participant) {
        String sql = "INSERT INTO energy_initiative_participants "
                + "(post_id, user_id, participation_status) "
                + "VALUES (?, ?, ?)";

        return jdbcTemplate.update(sql,
                participant.getPostId(),
                participant.getUserId(),
                participant.getParticipationStatus());
    }

    public int updateParticipationStatus(long id, String status) {
        String sql = "UPDATE energy_initiative_participants "
                + "SET participation_status = ? WHERE participation_id = ?";

        return jdbcTemplate.update(sql, status, id);
    }

    public int deleteParticipant(long id) {
        String sql = "DELETE FROM energy_initiative_participants "
                + "WHERE participation_id = ?";

        return jdbcTemplate.update(sql, id);
    }
}
