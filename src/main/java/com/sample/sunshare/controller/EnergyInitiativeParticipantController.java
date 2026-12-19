
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyInitiativeParticipant;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.service.EnergyInitiativeParticipantService;

@RestController
@RequestMapping("/api/initiative-participants")
public class EnergyInitiativeParticipantController {

    @Autowired
    private EnergyInitiativeParticipantService participantService;

    @GetMapping
    public List<EnergyInitiativeParticipant> getAllParticipants() {
        return participantService.getAllParticipants();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getParticipantById(@PathVariable long id) {
        try {
            EnergyInitiativeParticipant participant =
                    participantService.getParticipantById(id);

            if (participant == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(participant);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/post/{postId}")
    public List<EnergyInitiativeParticipant> getParticipantsByPost(
            @PathVariable long postId) {
        return participantService.getParticipantsByPost(postId);
    }

    @GetMapping("/user/{userId}")
    public List<EnergyInitiativeParticipant> getParticipantsByUser(
            @PathVariable long userId) {
        return participantService.getParticipantsByUser(userId);
    }

    @PostMapping
    public ResponseEntity<String> addParticipant(
            @RequestBody EnergyInitiativeParticipant participant) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        if (!caller.isCoordinator()) {
            participant.setUserId(caller.userId());
        }
        try {
            participantService.addParticipant(participant);

            return ResponseEntity.ok(
                    "User joined the initiative successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<String> updateParticipationStatus(
            @PathVariable long id,
            @RequestParam String status) {
        try {
            EnergyInitiativeParticipant existing = participantService.getParticipantById(id);
            if (existing != null) {
                AuthContextHolder.requireSelfOrCoordinator(existing.getUserId());
            }
            int result = participantService.updateParticipationStatus(id, status);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Participation status updated successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteParticipant(@PathVariable long id) {
        try {
            EnergyInitiativeParticipant existing = participantService.getParticipantById(id);
            if (existing != null) {
                AuthContextHolder.requireSelfOrCoordinator(existing.getUserId());
            }
            int result = participantService.deleteParticipant(id);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Participant deleted successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

