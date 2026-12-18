package com.sample.sunshare.dao;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.BeanPropertyRowMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sample.sunshare.model.ReadingReview;

@Repository
public class ReadingReviewDAO {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Get all reviews
    public List<ReadingReview> getAllReviews() {
        String sql = "SELECT * FROM reading_reviews ORDER BY review_id DESC";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(ReadingReview.class));
    }

    // Get review by ID
    public ReadingReview getReviewById(long id) {
        String sql = "SELECT * FROM reading_reviews WHERE review_id = ?";

        List<ReadingReview> list = jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(ReadingReview.class), id);

        return list.isEmpty() ? null : list.get(0);
    }

    // Get reviews by reading ID
    public List<ReadingReview> getReviewsByReading(long readingId) {
        String sql = "SELECT * FROM reading_reviews WHERE reading_id = ?";

        return jdbcTemplate.query(sql,
                new BeanPropertyRowMapper<>(ReadingReview.class), readingId);
    }

    // Add review
    public int addReview(ReadingReview review) {
        String sql = "INSERT INTO reading_reviews "
                + "(reading_id, coordinator_id, review_status, review_comments) "
                + "VALUES (?, ?, ?, ?)";

        return jdbcTemplate.update(sql,
                review.getReadingId(),
                review.getCoordinatorId(),
                review.getReviewStatus(),
                review.getReviewComments());
    }
}
