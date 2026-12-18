
package com.sample.sunshare.service;

import java.math.BigDecimal;
import java.sql.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.EnergyOfferDAO;
import com.sample.sunshare.model.EnergyOffer;

@Service
public class EnergyOfferService {

    @Autowired
    private EnergyOfferDAO energyOfferDAO;

    // Get all offers
    public List<EnergyOffer> getAllOffers() {

        return energyOfferDAO.getAllOffers();
    }

    // Get offer by ID
    public EnergyOffer getOfferById(long offerId) {

        return energyOfferDAO.getOfferById(offerId);
    }

    // Get offers by user
    public List<EnergyOffer> getOffersByUser(long userId) {

        return energyOfferDAO.getOffersByUser(userId);
    }

    // Get offers by community
    public List<EnergyOffer> getOffersByCommunity(long communityId) {

        return energyOfferDAO.getOffersByCommunity(communityId);
    }

    // Create energy offer
    public String createOffer(EnergyOffer offer) {

        // Validate required details
        if (offer.getUserId() <= 0 ||
            offer.getInstallationId() <= 0 ||
            offer.getCommunityId() <= 0 ||
            offer.getReadingId() <= 0) {

            throw new IllegalArgumentException(
                    "Invalid user, installation, community or reading ID");
        }

        // Validate offered energy
        if (offer.getOfferedKwh() == null ||
            offer.getOfferedKwh().compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "Offered energy must be greater than zero");
        }

        // Validate price
        if (offer.getPricePerKwh() == null) {
            offer.setPricePerKwh(BigDecimal.ZERO);
        }

        if (offer.getPricePerKwh().compareTo(BigDecimal.ZERO) < 0) {

            throw new IllegalArgumentException(
                    "Price cannot be negative");
        }

        // Validate availability dates
        Date from = offer.getAvailableFrom();
        Date until = offer.getAvailableUntil();

        if (from == null || until == null || until.before(from)) {

            throw new IllegalArgumentException(
                    "Invalid offer availability dates");
        }

        // Check approved reading and verified grid export
        BigDecimal verifiedExport =
                energyOfferDAO.getVerifiedExportKwh(
                        offer.getReadingId(),
                        offer.getUserId(),
                        offer.getInstallationId(),
                        offer.getCommunityId());

        if (verifiedExport == null ||
            verifiedExport.compareTo(BigDecimal.ZERO) <= 0) {

            throw new IllegalArgumentException(
                    "No verified grid export found. "
                    + "Only approved readings can create offers.");
        }

        // Check already offered energy
        BigDecimal alreadyOffered =
                energyOfferDAO.getTotalOfferedKwhByReading(
                        offer.getReadingId());

        BigDecimal remainingEnergy =
                verifiedExport.subtract(alreadyOffered);

        // Prevent excess energy offers
        if (offer.getOfferedKwh().compareTo(remainingEnergy) > 0) {

            throw new IllegalArgumentException(
                    "Insufficient energy. Remaining available energy: "
                    + remainingEnergy + " kWh");
        }

        // Save offer
        int result = energyOfferDAO.addOffer(offer);

        if (result > 0) {

            return "Energy offer created successfully!";
        }

        return "Failed to create energy offer.";
    }

    // Update offer status
    public String updateOfferStatus(long offerId, String status) {

        if (energyOfferDAO.getOfferById(offerId) == null) {

            throw new IllegalArgumentException(
                    "Energy offer not found");
        }

        if (status == null ||
            !(status.equals("AVAILABLE") ||
              status.equals("RESERVED") ||
              status.equals("COMPLETED") ||
              status.equals("CANCELLED"))) {

            throw new IllegalArgumentException(
                    "Invalid offer status");
        }

        int result = energyOfferDAO.updateOfferStatus(
                offerId, status);

        return result > 0
                ? "Offer status updated successfully!"
                : "Offer status update failed.";
    }
}
