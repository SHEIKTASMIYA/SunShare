
package com.sample.sunshare.service;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.EnergyInitiativeParticipantDAO;
import com.sample.sunshare.model.EnergyInitiativeParticipant;

@Service
public class EnergyInitiativeParticipantService {

    @Autowired
    private EnergyInitiativeParticipantDAO participantDAO;

    private static final List<String> VALID_STATUSES =
            Arrays.asList("INTERESTED", "WITHDRAWN");

    public List<EnergyInitiativeParticipant> getAllParticipants() {
        return participantDAO.getAllParticipants();
    }

    public EnergyInitiativeParticipant getParticipantById(long id) {
        validateId(id);
        return participantDAO.getParticipantById(id);
    }

    public List<EnergyInitiativeParticipant> getParticipantsByPost(long postId) {
        validateId(postId);
        return participantDAO.getParticipantsByPost(postId);
    }

    public List<EnergyInitiativeParticipant> getParticipantsByUser(long userId) {
        validateId(userId);
        return participantDAO.getParticipantsByUser(userId);
    }

    public int addParticipant(EnergyInitiativeParticipant participant) {

        if (participant == null) {
            throw new IllegalArgumentException(
                    "Participation details are required");
        }

        if (participant.getPostId() <= 0 || participant.getUserId() <= 0) {
            throw new IllegalArgumentException(
                    "Valid post ID and user ID are required");
        }

        if (participant.getParticipationStatus() == null
                || participant.getParticipationStatus().isBlank()) {
            participant.setParticipationStatus("INTERESTED");
        }

        String status = normalizeStatus(participant.getParticipationStatus());
        participant.setParticipationStatus(status);

        try {
            return participantDAO.addParticipant(participant);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException(
                    "User has already joined this initiative");
        }
    }

    public int updateParticipationStatus(long id, String status) {
        validateId(id);
        String normalizedStatus = normalizeStatus(status);
        return participantDAO.updateParticipationStatus(id, normalizedStatus);
    }

    public int deleteParticipant(long id) {
        validateId(id);
        return participantDAO.deleteParticipant(id);
    }

    private String normalizeStatus(String status) {

        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException(
                    "Participation status is required");
        }

        String normalized = status.trim().toUpperCase();

        if (!VALID_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Status must be INTERESTED or WITHDRAWN");
        }

        return normalized;
    }

    private void validateId(long id) {
        if (id <= 0) {
            throw new IllegalArgumentException(
                    "ID must be greater than zero");
        }
    }
}

