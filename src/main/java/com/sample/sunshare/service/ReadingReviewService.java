
package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.sunshare.dao.ReadingReviewDAO;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.NotificationDAO;
import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.Notification;
import com.sample.sunshare.model.ReadingReview;

@Service
public class ReadingReviewService {

    @Autowired
    private ReadingReviewDAO readingReviewDAO;

    @Autowired
    private EnergyReadingDAO energyReadingDAO;

    @Autowired(required = false)
    private NotificationDAO notificationDAO;

    // Get all reviews
    public List<ReadingReview> getAllReviews() {
        return readingReviewDAO.getAllReviews();
    }

    // Get review by ID
    public ReadingReview getReviewById(long id) {
        validateId(id);
        return readingReviewDAO.getReviewById(id);
    }

    // Get reviews by reading ID
    public List<ReadingReview> getReviewsByReading(long readingId) {
        validateId(readingId);
        return readingReviewDAO.getReviewsByReading(readingId);
    }

    // Add review and update energy reading status
    @Transactional
    public int addReview(ReadingReview review) {

        if (review == null) {
            throw new IllegalArgumentException(
                    "Review details are required");
        }

        if (review.getReadingId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid reading ID is required");
        }

        if (review.getCoordinatorId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid coordinator ID is required");
        }

        if (review.getReviewStatus() == null
                || review.getReviewStatus().trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Review status is required");
        }

        String status = review.getReviewStatus().trim().toUpperCase();

        if (!status.equals("APPROVED")
                && !status.equals("REJECTED")) {
            throw new IllegalArgumentException(
                    "Review status must be APPROVED or REJECTED");
        }

        review.setReviewStatus(status);

        // Insert review
        int result = readingReviewDAO.addReview(review);

        // Update energy reading status
        int updated;

        if ("APPROVED".equals(status)) {
            updated = energyReadingDAO.approveReading(
                    review.getReadingId());
        } else {
            updated = energyReadingDAO.rejectReading(
                    review.getReadingId());
        }

        if (updated == 0) {
            throw new IllegalArgumentException(
                    "Reading not found or already reviewed");
        }

        if (notificationDAO != null) {
            EnergyReading reading = energyReadingDAO.getReadingById(review.getReadingId());
            if (reading != null) {
                Notification note = new Notification();
                note.setUserId(reading.getUserId());
                note.setTitle("Reading " + status);
                note.setMessage("APPROVED".equals(status)
                        ? "Your reading #" + reading.getReadingId() + " (" + reading.getPeriodStart() + " to " + reading.getPeriodEnd() + ") was APPROVED."
                        : "Your reading #" + reading.getReadingId() + " was REJECTED"
                          + (review.getReviewComments() != null && !review.getReviewComments().isBlank()
                             ? ": " + review.getReviewComments()
                             : "."));
                note.setNotificationType("APPROVED".equals(status) ? "READING_APPROVED" : "READING_REJECTED");
                notificationDAO.addNotification(note);
            }
        }

        return result;
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid ID");
        }
    }
}
