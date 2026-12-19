
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.sunshare.dao.AiStorageDAO;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.InstallationDAO;
import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.Installation;

@Service
public class EnergyReadingService {

    private static final Logger log = LoggerFactory.getLogger(EnergyReadingService.class);

    @Autowired
    private EnergyReadingDAO energyReadingDAO;

    @Autowired(required = false)
    private InstallationDAO installationDAO;

    @Autowired(required = false)
    private AiStorageDAO aiStorageDAO;

    @Autowired(required = false)
    private MlIntegrationService mlIntegrationService;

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


    @Transactional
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

        if ((reading.getGridImportKwh() != null && reading.getGridImportKwh().compareTo(BigDecimal.ZERO) < 0)
                || (reading.getGridExportKwh() != null && reading.getGridExportKwh().compareTo(BigDecimal.ZERO) < 0)
                || (reading.getSelfConsumptionKwh() != null && reading.getSelfConsumptionKwh().compareTo(BigDecimal.ZERO) < 0)) {
            throw new IllegalArgumentException(
                    "Grid import, grid export, and self-consumption must be non-negative");
        }

        if (reading.getGridExportKwh() != null
                && reading.getGridExportKwh().compareTo(reading.getGenerationKwh()) > 0) {
            throw new IllegalArgumentException(
                    "Grid export cannot exceed total generation");
        }

        if (reading.getSelfConsumptionKwh() != null
                && reading.getSelfConsumptionKwh().compareTo(reading.getGenerationKwh()) > 0) {
            throw new IllegalArgumentException(
                    "Self-consumption cannot exceed total generation");
        }

        if ("INSTALLATION".equals(reading.getReadingSource())
                && reading.getInstallationId() == null) {
            throw new IllegalArgumentException(
                    "Installation ID is required");
        }

        if ("INSTALLATION".equals(reading.getReadingSource())
                && installationDAO != null) {
            Installation inst = installationDAO.getInstallationById(reading.getInstallationId());
            if (inst != null && inst.getCapacityKw() > 0) {
                long days = ChronoUnit.DAYS.between(reading.getPeriodStart(), reading.getPeriodEnd()) + 1;
                double physicalMaxKwh = inst.getCapacityKw() * 24.0 * days;
                double genVal = reading.getGenerationKwh().doubleValue();
                if (genVal > physicalMaxKwh) {
                    throw new IllegalArgumentException(String.format(
                            "Generation (%.2f kWh) exceeds physical maximum (%.2f kWh) for %.2f kW capacity over %d day(s).",
                            genVal, physicalMaxKwh, inst.getCapacityKw(), days));
                }
                double suspiciousThresholdKwh = inst.getCapacityKw() * 10.0 * days;
                if (genVal > suspiciousThresholdKwh) {
                    log.warn("Suspiciously high solar generation submitted: {} kWh for installation {} ({} kW, {} days)",
                            genVal, inst.getInstallationId(), inst.getCapacityKw(), days);
                }
            }
        }

        if ("MEMBER_METER".equals(reading.getReadingSource())) {

            if (reading.getInstallationId() != null
                    || reading.getGenerationKwh().compareTo(BigDecimal.ZERO) != 0) {
                throw new IllegalArgumentException(
                        "Member meter readings must have no installation "
                        + "and zero generation");
            }

            if (energyReadingDAO.existsMemberMeterReading(
                    reading.getUserId(), reading.getPeriodStart(), reading.getPeriodEnd())) {
                throw new DuplicateKeyException(
                        "A member meter reading already exists for this period");
            }
        }

        if (energyReadingDAO.existsOverlappingReading(
                reading.getUserId(),
                reading.getReadingSource(),
                reading.getInstallationId(),
                reading.getPeriodStart(),
                reading.getPeriodEnd())) {
            throw new DuplicateKeyException(
                    "An active (PENDING or APPROVED) reading already overlaps this reporting period");
        }

        int rows = energyReadingDAO.addReading(reading);
        if (rows > 0 && aiStorageDAO != null && mlIntegrationService != null) {
            Long readingId = aiStorageDAO.findLatestReadingId(
                    reading.getUserId(),
                    reading.getReadingSource(),
                    reading.getPeriodStart(),
                    reading.getPeriodEnd()
            );
            mlIntegrationService.checkReadingSilentlyOnSubmit(reading, readingId);
        }
        return rows;
    }

    public List<Map<String, Object>> getDataQualitySummary(
            long callerUserId, boolean isCoordinator, Long communityId) {
        if (installationDAO == null) {
            return List.of();
        }
        List<Installation> installations;
        if (isCoordinator) {
            installations = communityId != null
                    ? installationDAO.getInstallationsByCommunity(communityId)
                    : installationDAO.getAllInstallations();
        } else {
            installations = installationDAO.getInstallationsByUser(callerUserId);
        }

        YearMonth lastCompletedMonth = YearMonth.now().minusMonths(1);
        List<Map<String, Object>> summary = new ArrayList<>();

        for (Installation inst : installations) {
            List<EnergyReading> instReadings = energyReadingDAO.getReadingsByInstallation(inst.getInstallationId());

            Set<String> submittedMonths = new LinkedHashSet<>();
            Set<String> approvedMonths = new LinkedHashSet<>();
            YearMonth earliestReadingYm = null;

            for (EnergyReading r : instReadings) {
                if (r.getPeriodStart() == null) continue;
                YearMonth ym = YearMonth.from(r.getPeriodStart());
                if (earliestReadingYm == null || ym.isBefore(earliestReadingYm)) {
                    earliestReadingYm = ym;
                }
                if (!"REJECTED".equalsIgnoreCase(r.getStatus())) {
                    submittedMonths.add(ym.toString());
                }
                if ("APPROVED".equalsIgnoreCase(r.getStatus())) {
                    approvedMonths.add(ym.toString());
                }
            }

            YearMonth startYm = inst.getCommissioningDate() != null
                    ? YearMonth.from(inst.getCommissioningDate())
                    : earliestReadingYm;

            List<String> expectedMonths = new ArrayList<>();
            List<String> missingMonths = new ArrayList<>();
            if (startYm != null && !startYm.isAfter(lastCompletedMonth)) {
                YearMonth cursor = startYm;
                while (!cursor.isAfter(lastCompletedMonth)) {
                    String ymStr = cursor.toString();
                    expectedMonths.add(ymStr);
                    if (!submittedMonths.contains(ymStr)) {
                        missingMonths.add(ymStr);
                    }
                    cursor = cursor.plusMonths(1);
                }
            }

            double completenessPct = expectedMonths.isEmpty()
                    ? 100.0
                    : Math.round(((expectedMonths.size() - missingMonths.size()) * 1000.0) / expectedMonths.size()) / 10.0;

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("installationId", inst.getInstallationId());
            item.put("installationName", inst.getInstallationName());
            item.put("communityId", inst.getCommunityId());
            item.put("userId", inst.getUserId());
            item.put("capacityKw", inst.getCapacityKw());
            item.put("commissioningDate", inst.getCommissioningDate());
            item.put("expectedMonthsCount", expectedMonths.size());
            item.put("submittedMonths", new ArrayList<>(submittedMonths));
            item.put("approvedMonths", new ArrayList<>(approvedMonths));
            item.put("missingMonths", missingMonths);
            item.put("completenessPct", completenessPct);
            summary.add(item);
        }

        return summary;
    }
    
}

