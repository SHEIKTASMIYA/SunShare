package com.sample.sunshare.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.CommunityMemberDAO;
import com.sample.sunshare.model.CommunityMember;

@Service
public class CommunityMemberService {

    @Autowired
    private CommunityMemberDAO communityMemberDAO;

    // Get all memberships
    public List<CommunityMember> getAllMembers() {
        return communityMemberDAO.getAllMembers();
    }

    // Get membership by ID
    public CommunityMember getMemberById(long id) {
        validateId(id);
        return communityMemberDAO.getMemberById(id);
    }

    // Get members of a community
    public List<CommunityMember> getMembersByCommunity(long communityId) {
        validateId(communityId);
        return communityMemberDAO.getMembersByCommunity(communityId);
    }

    // Get communities joined by a user
    public List<CommunityMember> getMembersByUser(long userId) {
        validateId(userId);
        return communityMemberDAO.getMembersByUser(userId);
    }

    // Join a community
    public int addMember(CommunityMember member) {

        if (member == null) {
            throw new IllegalArgumentException("Membership details are required");
        }

        if (member.getCommunityId() <= 0 || member.getUserId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid community ID and user ID are required");
        }

        List<CommunityMember> existingMembers =
                communityMemberDAO.getMembersByCommunity(member.getCommunityId());

        for (CommunityMember existing : existingMembers) {
            if (existing.getUserId() == member.getUserId()) {

                if ("ACTIVE".equalsIgnoreCase(existing.getMembershipStatus())) {
                    throw new IllegalArgumentException(
                            "User is already an active member of this community");
                }

                throw new IllegalArgumentException(
                        "Membership already exists. Update its status instead.");
            }
        }

        if (member.getMembershipStatus() == null
                || member.getMembershipStatus().trim().isEmpty()) {
            member.setMembershipStatus("ACTIVE");
        }

        String status = member.getMembershipStatus().toUpperCase();

        if (!status.equals("ACTIVE") && !status.equals("INACTIVE")) {
            throw new IllegalArgumentException(
                    "Status must be ACTIVE or INACTIVE");
        }

        member.setMembershipStatus(status);

        return communityMemberDAO.addMember(member);
    }

    // Update membership status
    public int updateMembershipStatus(long id, String status) {

        validateId(id);

        if (status == null || status.trim().isEmpty()) {
            throw new IllegalArgumentException("Membership status is required");
        }

        status = status.toUpperCase();

        if (!status.equals("ACTIVE") && !status.equals("INACTIVE")) {
            throw new IllegalArgumentException("Status must be ACTIVE or INACTIVE");
        }

        int result = communityMemberDAO.updateMembershipStatus(id, status);

        if (result == 0) {
            throw new IllegalArgumentException("Membership not found");
        }

        return result;
    }

    // Remove membership
    public int deleteMember(long id) {

        validateId(id);

        int result = communityMemberDAO.deleteMember(id);

        if (result == 0) {
            throw new IllegalArgumentException("Membership not found");
        }

        return result;
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException("Invalid ID");
        }
    }
}