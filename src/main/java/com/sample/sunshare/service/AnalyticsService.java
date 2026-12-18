
package com.sample.sunshare.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.AnalyticsDAO;

@Service
public class AnalyticsService {

    @Autowired
    private AnalyticsDAO analyticsDAO;

    public Map<String, Object> getCommunityEnergySummary(Long communityId) {

        validateId(communityId, "Community");

        return analyticsDAO.getCommunityEnergySummary(communityId);
    }

    public Map<String, Object> getUserEnergySummary(Long userId) {

        validateId(userId, "User");

        return analyticsDAO.getUserEnergySummary(userId);
    }

    public List<Map<String, Object>> getMonthlyEnergySummary(Long communityId) {

        validateId(communityId, "Community");

        return analyticsDAO.getMonthlyEnergySummary(communityId);
    }

    public Map<String, Object> getEnvironmentalImpact(Long communityId) {

        validateId(communityId, "Community");

        return analyticsDAO.getEnvironmentalImpact(communityId);
    }

    public Map<String, Object> getCommunityDashboard(Long communityId) {

        validateId(communityId, "Community");

        return analyticsDAO.getCommunityDashboard(communityId);
    }

    private void validateId(Long id, String entity) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                entity + " ID must be a positive number"
            );
        }
    }
}

