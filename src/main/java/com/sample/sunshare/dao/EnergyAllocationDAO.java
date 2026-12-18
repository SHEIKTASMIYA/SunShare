
package com.sample.sunshare.dao;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.EnergyAllocation;
import com.sample.sunshare.model.EnergyOffer;
import com.sample.sunshare.model.EnergyRequest;

@Repository
public class EnergyAllocationDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all allocations
    public List<EnergyAllocation> getAllAllocations() {

        String sql = "SELECT * FROM energy_allocations";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyAllocation.class));
    }

    // Get allocation by ID
    public EnergyAllocation getAllocationById(long allocationId) {

        String sql = "SELECT * FROM energy_allocations "
                   + "WHERE allocation_id = ?";

        List<EnergyAllocation> allocations = jdbcTemplate.query(
                sql,
                BeanPropertyRowMapper.newInstance(EnergyAllocation.class),
                allocationId);

        return allocations.isEmpty() ? null : allocations.get(0);
    }

 // Get allocation details with row lock
 public EnergyAllocation getAllocationForUpdate(long allocationId) {

     String sql = "SELECT * FROM energy_allocations "
                + "WHERE allocation_id = ? FOR UPDATE";

     List<EnergyAllocation> allocations = jdbcTemplate.query(
             sql,
             BeanPropertyRowMapper.newInstance(EnergyAllocation.class),
             allocationId
     );

     return allocations.isEmpty() ? null : allocations.get(0);
 }


    // Get allocations by offer ID
    public List<EnergyAllocation> getAllocationsByOffer(long offerId) {

        String sql = "SELECT * FROM energy_allocations "
                   + "WHERE offer_id = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyAllocation.class),
                offerId);
    }

    // Get allocations by request ID
    public List<EnergyAllocation> getAllocationsByRequest(long requestId) {

        String sql = "SELECT * FROM energy_allocations "
                   + "WHERE request_id = ?";

        return jdbcTemplate.query(sql,
                BeanPropertyRowMapper.newInstance(EnergyAllocation.class),
                requestId);
    }

    // Get offer details with row lock
    public EnergyOffer getOfferForUpdate(long offerId) {

        String sql = "SELECT * FROM energy_offers "
                   + "WHERE offer_id = ? FOR UPDATE";

        List<EnergyOffer> offers = jdbcTemplate.query(
                sql,
                BeanPropertyRowMapper.newInstance(EnergyOffer.class),
                offerId);

        return offers.isEmpty() ? null : offers.get(0);
    }

    // Get request details with row lock
    public EnergyRequest getRequestForUpdate(long requestId) {

        String sql = "SELECT * FROM energy_requests "
                   + "WHERE request_id = ? FOR UPDATE";

        List<EnergyRequest> requests = jdbcTemplate.query(
                sql,
                BeanPropertyRowMapper.newInstance(EnergyRequest.class),
                requestId);

        return requests.isEmpty() ? null : requests.get(0);
    }

    // Calculate total allocated energy for an offer
    public BigDecimal getTotalAllocatedByOffer(long offerId) {

        String sql = "SELECT COALESCE(SUM(allocated_kwh), 0) "
                   + "FROM energy_allocations "
                   + "WHERE offer_id = ? "
                   + "AND status != 'CANCELLED'";

        return jdbcTemplate.queryForObject(
                sql, BigDecimal.class, offerId);
    }

    // Calculate total allocated energy for a request
    public BigDecimal getTotalAllocatedByRequest(long requestId) {

        String sql = "SELECT COALESCE(SUM(allocated_kwh), 0) "
                   + "FROM energy_allocations "
                   + "WHERE request_id = ? "
                   + "AND status != 'CANCELLED'";

        return jdbcTemplate.queryForObject(
                sql, BigDecimal.class, requestId);
    }

    // Create energy allocation
    public int addAllocation(EnergyAllocation allocation) {

        String sql = "INSERT INTO energy_allocations "
                   + "(offer_id, request_id, allocated_kwh, "
                   + "price_per_kwh, status) "
                   + "VALUES (?, ?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                allocation.getOfferId(),
                allocation.getRequestId(),
                allocation.getAllocatedKwh(),
                allocation.getPricePerKwh(),
                "CONFIRMED");
    }

    // Update allocation status
    public int updateAllocationStatus(
            long allocationId, String status) {

        String sql = "UPDATE energy_allocations "
                   + "SET status = ? "
                   + "WHERE allocation_id = ?";

        return jdbcTemplate.update(sql, status, allocationId);
    }

    // Update energy offer status
    public int updateOfferStatus(long offerId, String status) {

        String sql = "UPDATE energy_offers "
                   + "SET status = ? "
                   + "WHERE offer_id = ?";

        return jdbcTemplate.update(sql, status, offerId);
    }

    // Update energy request status
    public int updateRequestStatus(long requestId, String status) {

        String sql = "UPDATE energy_requests "
                   + "SET status = ? "
                   + "WHERE request_id = ?";

        return jdbcTemplate.update(sql, status, requestId);
    }
}

