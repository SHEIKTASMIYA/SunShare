
package com.sample.sunshare.model;

import java.math.BigDecimal;
import java.sql.Timestamp;

public class EnergyAllocation {

    private long allocationId;
    private long offerId;
    private long requestId;

    private BigDecimal allocatedKwh;
    private BigDecimal pricePerKwh;

    private String status;

    private Timestamp allocatedAt;
    private Timestamp updatedAt;

    public long getAllocationId() {
        return allocationId;
    }

    public void setAllocationId(long allocationId) {
        this.allocationId = allocationId;
    }

    public long getOfferId() {
        return offerId;
    }

    public void setOfferId(long offerId) {
        this.offerId = offerId;
    }

    public long getRequestId() {
        return requestId;
    }

    public void setRequestId(long requestId) {
        this.requestId = requestId;
    }

    public BigDecimal getAllocatedKwh() {
        return allocatedKwh;
    }

    public void setAllocatedKwh(BigDecimal allocatedKwh) {
        this.allocatedKwh = allocatedKwh;
    }

    public BigDecimal getPricePerKwh() {
        return pricePerKwh;
    }

    public void setPricePerKwh(BigDecimal pricePerKwh) {
        this.pricePerKwh = pricePerKwh;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Timestamp getAllocatedAt() {
        return allocatedAt;
    }

    public void setAllocatedAt(Timestamp allocatedAt) {
        this.allocatedAt = allocatedAt;
    }

    public Timestamp getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Timestamp updatedAt) {
        this.updatedAt = updatedAt;
    }
}
