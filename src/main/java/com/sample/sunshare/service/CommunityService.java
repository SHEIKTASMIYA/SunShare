package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.CommunityDAO;
import com.sample.sunshare.model.Community;

@Service
public class CommunityService {

    @Autowired
    private CommunityDAO communityDAO;

    // Get all communities
    public List<Community> getAllCommunities() {
        return communityDAO.getAllCommunities();
    }

    // Get community by ID
    public Community getCommunityById(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid community ID");
        }

        return communityDAO.getCommunityById(id);
    }

    // Create community
    public int addCommunity(Community community) {

        validateCommunity(community);

        return communityDAO.addCommunity(community);
    }

    // Update community
    public int updateCommunity(long id, Community community) {

        if (id <= 0) {
            throw new IllegalArgumentException("Invalid community ID");
        }

        validateCommunity(community);

        int result = communityDAO.updateCommunity(id, community);

        if (result == 0) {
            throw new IllegalArgumentException("Community not found");
        }

        return result;
    }

    // Delete community
    public int deleteCommunity(long id) {

        if (id <= 0) {
            throw new IllegalArgumentException("Invalid community ID");
        }

        int result = communityDAO.deleteCommunity(id);

        if (result == 0) {
            throw new IllegalArgumentException("Community not found");
        }

        return result;
    }

    // Validation
    private void validateCommunity(Community community) {

        if (community == null) {
            throw new IllegalArgumentException("Community details are required");
        }

        if (community.getCommunityName() == null
                || community.getCommunityName().trim().isEmpty()) {
            throw new IllegalArgumentException("Community name is required");
        }

        if (community.getCommunityName().length() > 150) {
            throw new IllegalArgumentException("Community name cannot exceed 150 characters");
        }

        if (community.getAddress() != null && community.getAddress().length() > 255) {
            throw new IllegalArgumentException("Address cannot exceed 255 characters");
        }

        if (community.getCity() != null && community.getCity().length() > 100) {
            throw new IllegalArgumentException("City cannot exceed 100 characters");
        }

        if (community.getState() != null && community.getState().length() > 100) {
            throw new IllegalArgumentException("State cannot exceed 100 characters");
        }

        if (community.getPostalCode() != null && community.getPostalCode().length() > 15) {
            throw new IllegalArgumentException("Postal code cannot exceed 15 characters");
        }

        if (community.getCoordinatorId() <= 0) {
            throw new IllegalArgumentException("Valid coordinator ID is required");
        }
    }
}
