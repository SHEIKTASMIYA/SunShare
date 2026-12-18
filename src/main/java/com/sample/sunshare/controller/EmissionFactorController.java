
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EmissionFactor;
import com.sample.sunshare.service.EmissionFactorService;

@RestController
@RequestMapping("/api/emission-factors")
public class EmissionFactorController {

    @Autowired
    private EmissionFactorService emissionFactorService;

    @GetMapping
    public List<EmissionFactor> getAllFactors() {
        return emissionFactorService.getAllFactors();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getFactorById(@PathVariable long id) {
        try {
            EmissionFactor factor = emissionFactorService.getFactorById(id);

            if (factor == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(factor);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/region/{region}")
    public List<EmissionFactor> getFactorsByRegion(
            @PathVariable String region) {
        return emissionFactorService.getFactorsByRegion(region);
    }

    @PostMapping
    public ResponseEntity<String> addFactor(
            @RequestBody EmissionFactor factor) {
        try {
            emissionFactorService.addFactor(factor);
            return ResponseEntity.ok("Emission factor created successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<String> updateFactor(
            @PathVariable long id,
            @RequestBody EmissionFactor factor) {
        try {
            int result = emissionFactorService.updateFactor(id, factor);

            if (result > 0) {
                return ResponseEntity.ok("Emission factor updated successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteFactor(@PathVariable long id) {
        try {
            int result = emissionFactorService.deleteFactor(id);

            if (result > 0) {
                return ResponseEntity.ok("Emission factor deleted successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

