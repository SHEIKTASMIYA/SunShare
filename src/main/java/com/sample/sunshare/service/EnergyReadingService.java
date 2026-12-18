
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.model.EnergyReading;

@Service
public class EnergyReadingService {

    @Autowired
    private EnergyReadingDAO energyReadingDAO;

    public List<EnergyReading> getAllReadings() {
        return energyReadingDAO.getAllReadings();
    }

    public EnergyReading getReadingById(long id) {
        return energyReadingDAO.getReadingById(id);
    }

    public List<EnergyReading> getReadingsByUser(long userId) {
        return energyReadingDAO.getReadingsByUser(userId);
    }

    // Get pending readings
    public List<EnergyReading> getPendingReadings() {
        return energyReadingDAO.getPendingReadings();
    }

    // Approve reading
    public int approveReading(long readingId) {
        return energyReadingDAO.approveReading(readingId);
    }

    // Reject reading
    public int rejectReading(long readingId) {
        return energyReadingDAO.rejectReading(readingId);
    }


    public int addReading(EnergyReading reading) {

        if (reading.getPeriodStart() == null
                || reading.getPeriodEnd() == null) {
            throw new IllegalArgumentException(
                    "Reading dates are required");
        }

        if (reading.getPeriodEnd().isBefore(reading.getPeriodStart())) {
            throw new IllegalArgumentException(
                    "End date cannot be before start date");
        }

        if (!"INSTALLATION".equals(reading.getReadingSource())
                && !"MEMBER_METER".equals(reading.getReadingSource())) {
            throw new IllegalArgumentException(
                    "Invalid reading source");
        }

        if (reading.getGenerationKwh() == null
                || reading.getConsumptionKwh() == null
                || reading.getGenerationKwh().compareTo(BigDecimal.ZERO) < 0
                || reading.getConsumptionKwh().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Generation and consumption must be non-negative");
        }

        if ("INSTALLATION".equals(reading.getReadingSource())
                && reading.getInstallationId() == null) {
            throw new IllegalArgumentException(
                    "Installation ID is required");
        }

        if ("MEMBER_METER".equals(reading.getReadingSource())) {

            if (reading.getInstallationId() != null
                    || reading.getGenerationKwh().compareTo(BigDecimal.ZERO) != 0) {
                throw new IllegalArgumentException(
                        "Member meter readings must have no installation "
                        + "and zero generation");
            }
        }

        return energyReadingDAO.addReading(reading);
    }
    
}

