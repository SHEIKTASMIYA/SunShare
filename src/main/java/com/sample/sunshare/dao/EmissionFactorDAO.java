
package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EmissionFactor;

@Repository
public class EmissionFactorDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public List<EmissionFactor> getAllFactors() {
        String sql = "SELECT * FROM emission_factors ORDER BY factor_id DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EmissionFactor.class));
    }

    public EmissionFactor getFactorById(long id) {
        String sql = "SELECT * FROM emission_factors WHERE factor_id = ?";

        List<EmissionFactor> factors = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EmissionFactor.class), id);

        return factors.isEmpty() ? null : factors.get(0);
    }

    public List<EmissionFactor> getFactorsByRegion(String region) {
        String sql = "SELECT * FROM emission_factors WHERE region = ? ORDER BY effective_from DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(EmissionFactor.class), region);
    }

    public int addFactor(EmissionFactor factor) {
        String sql = "INSERT INTO emission_factors "
                + "(region, factor_value, unit, source_name, effective_from, effective_to) "
                + "VALUES (?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                factor.getRegion(),
                factor.getFactorValue(),
                factor.getUnit(),
                factor.getSourceName(),
                factor.getEffectiveFrom(),
                factor.getEffectiveTo());
    }

    public int updateFactor(EmissionFactor factor) {
        String sql = "UPDATE emission_factors SET "
                + "region = ?, factor_value = ?, unit = ?, source_name = ?, "
                + "effective_from = ?, effective_to = ? "
                + "WHERE factor_id = ?";

        return jdbcTemplate.update(sql,
                factor.getRegion(),
                factor.getFactorValue(),
                factor.getUnit(),
                factor.getSourceName(),
                factor.getEffectiveFrom(),
                factor.getEffectiveTo(),
                factor.getFactorId());
    }

    public int deleteFactor(long id) {
        String sql = "DELETE FROM emission_factors WHERE factor_id = ?";
        return jdbcTemplate.update(sql, id);
    }
}
