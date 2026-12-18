
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.EmissionFactorDAO;
import com.sample.sunshare.model.EmissionFactor;

@Service
public class EmissionFactorService {

    @Autowired
    private EmissionFactorDAO emissionFactorDAO;

    public List<EmissionFactor> getAllFactors() {
        return emissionFactorDAO.getAllFactors();
    }

    public EmissionFactor getFactorById(long id) {
        validateId(id);
        return emissionFactorDAO.getFactorById(id);
    }

    public List<EmissionFactor> getFactorsByRegion(String region) {
        if (region == null || region.isBlank()) {
            throw new IllegalArgumentException("Region is required");
        }

        return emissionFactorDAO.getFactorsByRegion(region.trim());
    }

    public int addFactor(EmissionFactor factor) {
        validateFactor(factor);

        if (factor.getUnit() == null || factor.getUnit().isBlank()) {
            factor.setUnit("kg CO2e/kWh");
        }

        return emissionFactorDAO.addFactor(factor);
    }

    public int updateFactor(long id, EmissionFactor factor) {
        validateId(id);
        validateFactor(factor);

        if (factor.getUnit() == null || factor.getUnit().isBlank()) {
            factor.setUnit("kg CO2e/kWh");
        }

        factor.setFactorId(id);

        return emissionFactorDAO.updateFactor(factor);
    }

    public int deleteFactor(long id) {
        validateId(id);
        return emissionFactorDAO.deleteFactor(id);
    }

    private void validateFactor(EmissionFactor factor) {

        if (factor == null) {
            throw new IllegalArgumentException("Emission factor details are required");
        }

        if (factor.getRegion() == null || factor.getRegion().isBlank()) {
            throw new IllegalArgumentException("Region is required");
        }

        if (factor.getRegion().trim().length() > 100) {
            throw new IllegalArgumentException("Region cannot exceed 100 characters");
        }

        BigDecimal value = factor.getFactorValue();

        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Factor value must be zero or greater");
        }

        if (value.scale() > 6 || value.precision() > 12) {
            throw new IllegalArgumentException(
                    "Factor value exceeds DECIMAL(12,6) precision");
        }

        if (factor.getUnit() != null && factor.getUnit().length() > 30) {
            throw new IllegalArgumentException("Unit cannot exceed 30 characters");
        }

        if (factor.getSourceName() != null
                && factor.getSourceName().length() > 200) {
            throw new IllegalArgumentException(
                    "Source name cannot exceed 200 characters");
        }

        if (factor.getEffectiveFrom() == null) {
            throw new IllegalArgumentException("Effective from date is required");
        }

        if (factor.getEffectiveTo() != null
                && factor.getEffectiveTo().before(factor.getEffectiveFrom())) {
            throw new IllegalArgumentException(
                    "Effective to date cannot be before effective from date");
        }

        factor.setRegion(factor.getRegion().trim());
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("ID must be greater than zero");
        }
    }
}

