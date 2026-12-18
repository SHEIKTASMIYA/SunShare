
package com.sample.sunshare.model;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;

public class EmissionFactor {

    private long factorId;
    private String region;
    private BigDecimal factorValue;
    private String unit;
    private String sourceName;
    private Date effectiveFrom;
    private Date effectiveTo;
    private Timestamp createdAt;

    public long getFactorId() {
        return factorId;
    }

    public void setFactorId(long factorId) {
        this.factorId = factorId;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public BigDecimal getFactorValue() {
        return factorValue;
    }

    public void setFactorValue(BigDecimal factorValue) {
        this.factorValue = factorValue;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public String getSourceName() {
        return sourceName;
    }

    public void setSourceName(String sourceName) {
        this.sourceName = sourceName;
    }

    public Date getEffectiveFrom() {
        return effectiveFrom;
    }

    public void setEffectiveFrom(Date effectiveFrom) {
        this.effectiveFrom = effectiveFrom;
    }

    public Date getEffectiveTo() {
        return effectiveTo;
    }

    public void setEffectiveTo(Date effectiveTo) {
        this.effectiveTo = effectiveTo;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }
}
