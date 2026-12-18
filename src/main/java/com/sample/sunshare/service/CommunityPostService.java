
package com.sample.sunshare.service;

import java.util.List;
import java.util.Arrays;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.CommunityPostDAO;
import com.sample.sunshare.model.CommunityPost;

@Service
public class CommunityPostService {

    @Autowired
    private CommunityPostDAO communityPostDAO;

    private static final List<String> VALID_STATUSES =
            Arrays.asList("PENDING", "PUBLISHED", "REJECTED", "CLOSED");

    public List<CommunityPost> getAllPosts() {
        return communityPostDAO.getAllPosts();
    }

    public CommunityPost getPostById(long id) {
        validateId(id);
        return communityPostDAO.getPostById(id);
    }

    public List<CommunityPost> getPostsByCommunity(long communityId) {
        validateId(communityId);
        return communityPostDAO.getPostsByCommunity(communityId);
    }

    public List<CommunityPost> getPostsByCreator(long userId) {
        validateId(userId);
        return communityPostDAO.getPostsByCreator(userId);
    }

    public int addPost(CommunityPost post) {
        validatePost(post);
        post.setTitle(post.getTitle().trim());

        if (post.getPostStatus() == null || post.getPostStatus().isBlank()) {
            post.setPostStatus("PENDING");
        } else {
            post.setPostStatus(normalizeStatus(post.getPostStatus()));
        }

        if (!"PENDING".equals(post.getPostStatus())) {
            throw new IllegalArgumentException(
                    "New posts must have PENDING status");
        }

        return communityPostDAO.addPost(post);
    }

    public int updatePost(long id, CommunityPost post) {
        validateId(id);

        if (post == null) {
            throw new IllegalArgumentException("Post details are required");
        }

        validatePost(post);
        post.setTitle(post.getTitle().trim());
        post.setPostId(id);

        return communityPostDAO.updatePost(post);
    }

    public int updatePostStatus(long id, String status) {
        validateId(id);
        String normalizedStatus = normalizeStatus(status);
        return communityPostDAO.updatePostStatus(id, normalizedStatus);
    }

    public int deletePost(long id) {
        validateId(id);
        return communityPostDAO.deletePost(id);
    }

    private void validatePost(CommunityPost post) {
        if (post == null) {
            throw new IllegalArgumentException("Post details are required");
        }

        if (post.getCommunityId() <= 0 || post.getCreatedBy() <= 0) {
            throw new IllegalArgumentException(
                    "Valid community ID and creator ID are required");
        }

        if (post.getTitle() == null || post.getTitle().isBlank()) {
            throw new IllegalArgumentException("Post title is required");
        }

        if (post.getTitle().trim().length() > 200) {
            throw new IllegalArgumentException(
                    "Post title cannot exceed 200 characters");
        }

        if (post.getInitiativeType() != null
                && post.getInitiativeType().length() > 50) {
            throw new IllegalArgumentException(
                    "Initiative type cannot exceed 50 characters");
        }
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Post status is required");
        }

        String normalized = status.trim().toUpperCase();

        if (!VALID_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Status must be PENDING, PUBLISHED, REJECTED or CLOSED");
        }

        return normalized;
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("ID must be greater than zero");
        }
    }
}
