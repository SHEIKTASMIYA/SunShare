
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.SurplusEnergy;

@Repository
public class SurplusEnergyDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Calculate estimated surplus for each user

public List<SurplusEnergy> getAllSurplus() {

    String sql = """
        SELECT
            user_id AS userId,
            community_id AS communityId,
            SUM(generation_kwh) AS generatedKwh,
            SUM(consumption_kwh) AS consumedKwh,
            SUM(
                GREATEST(
                    generation_kwh - consumption_kwh, 0
                )
            ) AS surplusKwh
        FROM energy_readings
        WHERE status = 'APPROVED'
        GROUP BY user_id, community_id
        """;

    return jdbcTemplate.query(sql,
            BeanPropertyRowMapper.newInstance(
                    SurplusEnergy.class));
}


    // Get surplus for a particular user

public SurplusEnergy getSurplusByUser(long userId) {

    String sql = """
        SELECT
            user_id AS userId,
            community_id AS communityId,
            SUM(generation_kwh) AS generatedKwh,
            SUM(consumption_kwh) AS consumedKwh,
            SUM(
                GREATEST(
                    generation_kwh - consumption_kwh, 0
                )
            ) AS surplusKwh
        FROM energy_readings
        WHERE status = 'APPROVED'
        AND user_id = ?
        GROUP BY user_id, community_id
        """;

    List<SurplusEnergy> result = jdbcTemplate.query(
            sql,
            BeanPropertyRowMapper.newInstance(
                    SurplusEnergy.class),
            userId);

    return result.isEmpty() ? null : result.get(0);
}

}
