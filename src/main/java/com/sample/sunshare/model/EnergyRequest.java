
package com.sample.sunshare.model;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;

public class EnergyRequest {

    private long requestId;
    private long userId;
    private long communityId;

    private BigDecimal requestedKwh;
    private BigDecimal pricePerKwh;

    private Date requestDate;
    private Date requiredUntil;

    private String status;

    private Timestamp createdAt;
    private Timestamp updatedAt;

    public long getRequestId() {
        return requestId;
    }

    public void setRequestId(long requestId) {
        this.requestId = requestId;
    }

    public long getUserId() {
        return userId;
    }

    public void setUserId(long userId) {
        this.userId = userId;
    }

    public long getCommunityId() {
        return communityId;
    }

    public void setCommunityId(long communityId) {
        this.communityId = communityId;
    }

    public BigDecimal getRequestedKwh() {
        return requestedKwh;
    }

    public void setRequestedKwh(BigDecimal requestedKwh) {
        this.requestedKwh = requestedKwh;
    }

    public BigDecimal getPricePerKwh() {
        return pricePerKwh;
    }

    public void setPricePerKwh(BigDecimal pricePerKwh) {
        this.pricePerKwh = pricePerKwh;
    }

    public Date getRequestDate() {
        return requestDate;
    }

    public void setRequestDate(Date requestDate) {
        this.requestDate = requestDate;
    }

    public Date getRequiredUntil() {
        return requiredUntil;
    }

    public void setRequiredUntil(Date requiredUntil) {
        this.requiredUntil = requiredUntil;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }

    public Timestamp getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Timestamp updatedAt) {
        this.updatedAt = updatedAt;
    }
}

