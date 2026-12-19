
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.sql.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.EnergyRequestDAO;
import com.sample.sunshare.model.EnergyRequest;

@Service
public class EnergyRequestService {

    @Autowired
    private EnergyRequestDAO energyRequestDAO;

    // Get all energy requests
    public List<EnergyRequest> getAllRequests() {

        return energyRequestDAO.getAllRequests();
    }

    // Get request by ID
    public EnergyRequest getRequestById(long requestId) {

        return energyRequestDAO.getRequestById(requestId);
    }

    // Get requests by user
    public List<EnergyRequest> getRequestsByUser(long userId) {

        return energyRequestDAO.getRequestsByUser(userId);
    }

    // Get pending requests by community
    public List<EnergyRequest> getRequestsByCommunity(long communityId) {

        return energyRequestDAO.getRequestsByCommunity(communityId);
    }

    // Create energy request
    public String createRequest(EnergyRequest request) {

        // Validate user and community IDs
        if (request.getUserId() <= 0 ||
            request.getCommunityId() <= 0) {

            throw new IllegalArgumentException(
                    "Invalid user or community ID");
        }

        // Validate requested energy
        if (request.getRequestedKwh() == null ||
            request.getRequestedKwh().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Requested energy must be greater than zero");
        }

        // Validate price
        if (request.getPricePerKwh() != null &&
            request.getPricePerKwh().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Price must be greater than zero");
        }

        // Validate request dates
        Date requestDate = request.getRequestDate();
        Date requiredUntil = request.getRequiredUntil();

        if (requestDate == null) {

            throw new IllegalArgumentException(
                    "Request date is required");
        }

        if (requiredUntil != null &&
            requiredUntil.before(requestDate)) {

            throw new IllegalArgumentException(
                    "Required until date cannot be before request date");
        }

        if (energyRequestDAO.existsActiveRequest(
                request.getUserId(), request.getCommunityId(), requestDate)) {
            throw new IllegalArgumentException(
                    "An active energy request already exists for this community and date");
        }

        // Save request
        int result = energyRequestDAO.addRequest(request);

        if (result > 0) {

            return "Energy request created successfully!";
        }

        return "Failed to create energy request.";
    }

    // Update request status
    public String updateRequestStatus(long requestId, String status) {

        if (energyRequestDAO.getRequestById(requestId) == null) {

            throw new IllegalArgumentException(
                    "Energy request not found");
        }

        if (status == null ||
            !(status.equals("PENDING") ||
              status.equals("APPROVED") ||
              status.equals("REJECTED") ||
              status.equals("ALLOCATED") ||
              status.equals("CANCELLED"))) {

            throw new IllegalArgumentException(
                    "Invalid request status");
        }

        int result = energyRequestDAO.updateRequestStatus(
                requestId, status);

        return result > 0
                ? "Request status updated successfully!"
                : "Request status update failed.";
    }
}
