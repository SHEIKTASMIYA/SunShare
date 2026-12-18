

package com.sample.sunshare.model;

import java.math.BigDecimal;

public class SurplusEnergy {

    private long userId;
    private long communityId;
    private BigDecimal generatedKwh;
    private BigDecimal consumedKwh;
    private BigDecimal surplusKwh;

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

    public BigDecimal getGeneratedKwh() {
        return generatedKwh;
    }

    public void setGeneratedKwh(BigDecimal generatedKwh) {
        this.generatedKwh = generatedKwh;
    }

    public BigDecimal getConsumedKwh() {
        return consumedKwh;
    }

    public void setConsumedKwh(BigDecimal consumedKwh) {
        this.consumedKwh = consumedKwh;
    }

    public BigDecimal getSurplusKwh() {
        return surplusKwh;
    }

    public void setSurplusKwh(BigDecimal surplusKwh) {
        this.surplusKwh = surplusKwh;
    }
}
