
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.SurplusEnergy;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.SurplusEnergyService;

@RestController
@RequestMapping("/api/surplus")
public class SurplusEnergyController {

    @Autowired
    private SurplusEnergyService surplusEnergyService;

    // Get surplus of all users
    @GetMapping
    public List<SurplusEnergy> getAllSurplus() {
        return surplusEnergyService.getAllSurplus();
    }

    // Get surplus of a particular user
    @GetMapping("/user/{userId}")
    public ResponseEntity<SurplusEnergy> getSurplusByUser(
            @PathVariable long userId) {
        AuthContextHolder.requireSelfOrCoordinator(userId);
        SurplusEnergy surplus =
                surplusEnergyService.getSurplusByUser(userId);

        if (surplus == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(surplus);
    }
}
