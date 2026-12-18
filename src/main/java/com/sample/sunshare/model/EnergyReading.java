
package com.sample.sunshare.model;

import java.math.BigDecimal;
import java.time.LocalDate;

public class EnergyReading {

    private long readingId;
    private long userId;
    private Long installationId;
    private long communityId;
    private String readingSource;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private BigDecimal generationKwh;
    private BigDecimal consumptionKwh;
    private BigDecimal gridImportKwh;
    private BigDecimal gridExportKwh;
    private BigDecimal selfConsumptionKwh;
    private String status;

    public long getReadingId() {
        return readingId;
    }

    public void setReadingId(long readingId) {
        this.readingId = readingId;
    }

    public long getUserId() {
        return userId;
    }

    public void setUserId(long userId) {
        this.userId = userId;
    }

    public Long getInstallationId() {
        return installationId;
    }

    public void setInstallationId(Long installationId) {
        this.installationId = installationId;
    }

    public long getCommunityId() {
        return communityId;
    }

    public void setCommunityId(long communityId) {
        this.communityId = communityId;
    }

    public String getReadingSource() {
        return readingSource;
    }

    public void setReadingSource(String readingSource) {
        this.readingSource = readingSource;
    }

    public LocalDate getPeriodStart() {
        return periodStart;
    }

    public void setPeriodStart(LocalDate periodStart) {
        this.periodStart = periodStart;
    }

    public LocalDate getPeriodEnd() {
        return periodEnd;
    }

    public void setPeriodEnd(LocalDate periodEnd) {
        this.periodEnd = periodEnd;
    }

    public BigDecimal getGenerationKwh() {
        return generationKwh;
    }

    public void setGenerationKwh(BigDecimal generationKwh) {
        this.generationKwh = generationKwh;
    }

    public BigDecimal getConsumptionKwh() {
        return consumptionKwh;
    }

    public void setConsumptionKwh(BigDecimal consumptionKwh) {
        this.consumptionKwh = consumptionKwh;
    }

    public BigDecimal getGridImportKwh() {
        return gridImportKwh;
    }

    public void setGridImportKwh(BigDecimal gridImportKwh) {
        this.gridImportKwh = gridImportKwh;
    }

    public BigDecimal getGridExportKwh() {
        return gridExportKwh;
    }

    public void setGridExportKwh(BigDecimal gridExportKwh) {
        this.gridExportKwh = gridExportKwh;
    }

    public BigDecimal getSelfConsumptionKwh() {
        return selfConsumptionKwh;
    }

    public void setSelfConsumptionKwh(BigDecimal selfConsumptionKwh) {
        this.selfConsumptionKwh = selfConsumptionKwh;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
