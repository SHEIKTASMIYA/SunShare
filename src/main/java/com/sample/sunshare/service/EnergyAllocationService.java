
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.sunshare.dao.EnergyAllocationDAO;
import com.sample.sunshare.model.EnergyAllocation;
import com.sample.sunshare.model.EnergyOffer;
import com.sample.sunshare.model.EnergyRequest;

@Service
public class EnergyAllocationService {

    @Autowired
    private EnergyAllocationDAO energyAllocationDAO;

    // Get all allocations
    public List<EnergyAllocation> getAllAllocations() {

        return energyAllocationDAO.getAllAllocations();
    }

    // Get allocation by ID
    public EnergyAllocation getAllocationById(long allocationId) {

        return energyAllocationDAO.getAllocationById(allocationId);
    }

    // Get allocations by offer
    public List<EnergyAllocation> getAllocationsByOffer(long offerId) {

        return energyAllocationDAO.getAllocationsByOffer(offerId);
    }

    // Get allocations by request
    public List<EnergyAllocation> getAllocationsByRequest(long requestId) {

        return energyAllocationDAO.getAllocationsByRequest(requestId);
    }

    // Create energy allocation
    @Transactional
    public String createAllocation(EnergyAllocation allocation) {

        if (allocation.getOfferId() <= 0 ||
            allocation.getRequestId() <= 0) {

            throw new IllegalArgumentException(
                    "Invalid offer ID or request ID");
        }

        BigDecimal quantity = allocation.getAllocatedKwh();

        if (quantity == null ||
            quantity.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Allocated energy must be greater than zero");
        }

        // Lock and retrieve offer
        EnergyOffer offer =
                energyAllocationDAO.getOfferForUpdate(
                        allocation.getOfferId());

        if (offer == null) {
            throw new IllegalArgumentException(
                    "Energy offer not found");
        }

        // Lock and retrieve request
        EnergyRequest request =
                energyAllocationDAO.getRequestForUpdate(
                        allocation.getRequestId());

        if (request == null) {
            throw new IllegalArgumentException(
                    "Energy request not found");
        }

        // Check community
        if (offer.getCommunityId() != request.getCommunityId()) {

            throw new IllegalArgumentException(
                    "Offer and request must belong to the same community");
        }

        // Check offer status
        if (!"AVAILABLE".equals(offer.getStatus()) &&
            !"RESERVED".equals(offer.getStatus())) {

            throw new IllegalArgumentException(
                    "Energy offer is not available");
        }

        // Check request status
        if (!"PENDING".equals(request.getStatus()) &&
            !"APPROVED".equals(request.getStatus())) {

            throw new IllegalArgumentException(
                    "Energy request cannot be allocated");
        }

        // Calculate remaining offer quantity
        BigDecimal totalOffered = offer.getOfferedKwh();

        BigDecimal alreadyOffered =
                energyAllocationDAO.getTotalAllocatedByOffer(
                        allocation.getOfferId());

        BigDecimal availableEnergy =
                totalOffered.subtract(alreadyOffered);

        if (quantity.compareTo(availableEnergy) > 0) {

            throw new IllegalArgumentException(
                    "Insufficient energy available in offer");
        }

        // Calculate remaining request quantity
        BigDecimal requestedEnergy = request.getRequestedKwh();

        BigDecimal alreadyRequested =
                energyAllocationDAO.getTotalAllocatedByRequest(
                        allocation.getRequestId());

        BigDecimal remainingRequest =
                requestedEnergy.subtract(alreadyRequested);

        if (quantity.compareTo(remainingRequest) > 0) {

            throw new IllegalArgumentException(
                    "Allocation exceeds requested energy");
        }

        // Check agreed price
        BigDecimal offerPrice = offer.getPricePerKwh();

        if (offerPrice == null) {
            offerPrice = BigDecimal.ZERO;
        }

        BigDecimal maximumPrice = request.getPricePerKwh();

        if (maximumPrice != null &&
            offerPrice.compareTo(maximumPrice) > 0) {

            throw new IllegalArgumentException(
                    "Offer price exceeds requested price");
        }

        // Set allocation price
        allocation.setPricePerKwh(offerPrice);

        // Save allocation
        int result =
                energyAllocationDAO.addAllocation(allocation);

        if (result <= 0) {
            throw new RuntimeException(
                    "Failed to create energy allocation");
        }

        // Calculate remaining quantities after allocation
        BigDecimal remainingOffer =
                availableEnergy.subtract(quantity);

        BigDecimal remainingDemand =
                remainingRequest.subtract(quantity);

        // Update offer status
        String offerStatus =
                remainingOffer.compareTo(BigDecimal.ZERO) == 0
                ? "COMPLETED" : "RESERVED";

        energyAllocationDAO.updateOfferStatus(
                allocation.getOfferId(), offerStatus);

        // Update request status
        if (remainingDemand.compareTo(BigDecimal.ZERO) == 0) {

            energyAllocationDAO.updateRequestStatus(
                    allocation.getRequestId(), "ALLOCATED");
        }

        return "Energy allocated successfully!";
    }

    // Update allocation status
  

@Transactional
public String updateAllocationStatus(long allocationId, String status) {

    if (status == null ||
        !(status.equals("CONFIRMED") ||
          status.equals("COMPLETED") ||
          status.equals("CANCELLED"))) {

        throw new IllegalArgumentException("Invalid allocation status");
    }

    // Lock allocation
    EnergyAllocation allocation =
            energyAllocationDAO.getAllocationForUpdate(allocationId);

    if (allocation == null) {
        throw new IllegalArgumentException("Allocation not found");
    }

    String oldStatus = allocation.getStatus();

    if (oldStatus.equals(status)) {
        return "Allocation already has this status.";
    }

    if (oldStatus.equals("CANCELLED")) {
        throw new IllegalArgumentException(
                "A cancelled allocation cannot be changed");
    }

    if (oldStatus.equals("COMPLETED") &&
        status.equals("CANCELLED")) {
        throw new IllegalArgumentException(
                "Completed allocation cannot be cancelled");
    }

    // Lock offer and request
    EnergyOffer offer =
            energyAllocationDAO.getOfferForUpdate(allocation.getOfferId());

    EnergyRequest request =
            energyAllocationDAO.getRequestForUpdate(allocation.getRequestId());

    if (offer == null || request == null) {
        throw new IllegalArgumentException(
                "Related offer or request not found");
    }

    // Update allocation status
    int result = energyAllocationDAO.updateAllocationStatus(
            allocationId, status);

    if (result <= 0) {
        throw new RuntimeException(
                "Failed to update allocation status");
    }

    // Restore offer and request quantities when cancelled
    if (status.equals("CANCELLED")) {

        BigDecimal totalOfferAllocated =
                energyAllocationDAO.getTotalAllocatedByOffer(
                        allocation.getOfferId());

        BigDecimal totalRequestAllocated =
                energyAllocationDAO.getTotalAllocatedByRequest(
                        allocation.getRequestId());

        BigDecimal remainingOffer =
                offer.getOfferedKwh().subtract(totalOfferAllocated);

        BigDecimal remainingRequest =
                request.getRequestedKwh().subtract(totalRequestAllocated);

        // Restore offer status only if it was not manually cancelled
        if (!"CANCELLED".equals(offer.getStatus())) {

            String offerStatus =
                    remainingOffer.compareTo(BigDecimal.ZERO) > 0
                    ? "AVAILABLE" : "COMPLETED";

            energyAllocationDAO.updateOfferStatus(
                    allocation.getOfferId(), offerStatus);
        }

        // Restore request status if it is no longer fully allocated
        String requestStatus =
                remainingRequest.compareTo(BigDecimal.ZERO) > 0
                ? "PENDING" : "ALLOCATED";

        energyAllocationDAO.updateRequestStatus(
                allocation.getRequestId(), requestStatus);
    }

    return "Allocation status updated successfully!";
}

}

