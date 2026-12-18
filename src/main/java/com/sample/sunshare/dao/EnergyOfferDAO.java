
package com.sample.sunshare.dao;

import java.math.BigDecimal;
import java.sql.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EnergyOffer;

@Repository
public class EnergyOfferDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all energy offers
    public List<EnergyOffer> getAllOffers() {

        String sql = "SELECT * FROM energy_offers";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyOffer.class));
    }

    // Get offer by ID
    public EnergyOffer getOfferById(long offerId) {

        String sql = "SELECT * FROM energy_offers WHERE offer_id = ?";

        List<EnergyOffer> offers = jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyOffer.class),
                offerId);

        return offers.isEmpty() ? null : offers.get(0);
    }

    // Get offers by user
    public List<EnergyOffer> getOffersByUser(long userId) {

        String sql = "SELECT * FROM energy_offers WHERE user_id = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyOffer.class),
                userId);
    }

    // Get offers by community
    public List<EnergyOffer> getOffersByCommunity(long communityId) {

        String sql = "SELECT * FROM energy_offers "
                   + "WHERE community_id = ? "
                   + "AND status = 'AVAILABLE'";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyOffer.class),
                communityId);
    }

    // Get verified grid export from an approved reading
    public BigDecimal getVerifiedExportKwh(
            long readingId,
            long userId,
            long installationId,
            long communityId) {

        String sql = "SELECT grid_export_kwh "
                   + "FROM energy_readings "
                   + "WHERE reading_id = ? "
                   + "AND user_id = ? "
                   + "AND installation_id = ? "
                   + "AND community_id = ? "
                   + "AND status = 'APPROVED' "
                   + "AND reading_source = 'INSTALLATION'";

        List<BigDecimal> result = jdbcTemplate.query(
                sql,
                (rs, rowNum) -> rs.getBigDecimal("grid_export_kwh"),
                readingId,
                userId,
                installationId,
                communityId);

        return result.isEmpty() ? null : result.get(0);
    }

    // Insert energy offer
    public int addOffer(EnergyOffer offer) {

        String sql = "INSERT INTO energy_offers "
                   + "(user_id, installation_id, community_id, "
                   + "reading_id, offered_kwh, price_per_kwh, "
                   + "available_from, available_until, status) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                offer.getUserId(),
                offer.getInstallationId(),
                offer.getCommunityId(),
                offer.getReadingId(),
                offer.getOfferedKwh(),
                offer.getPricePerKwh(),
                offer.getAvailableFrom(),
                offer.getAvailableUntil(),
                "AVAILABLE");
    }

    // Update offer status
    public int updateOfferStatus(long offerId, String status) {

        String sql = "UPDATE energy_offers "
                   + "SET status = ? "
                   + "WHERE offer_id = ?";

        return jdbcTemplate.update(sql, status, offerId);
    }

 // Get already committed offers for a reading
 public BigDecimal getTotalOfferedKwhByReading(long readingId) {

     String sql = "SELECT COALESCE(SUM(offered_kwh), 0) "
                + "FROM energy_offers "
                + "WHERE reading_id = ? "
                + "AND status != 'CANCELLED'";

     return jdbcTemplate.queryForObject(
             sql, BigDecimal.class, readingId);
 }

}
