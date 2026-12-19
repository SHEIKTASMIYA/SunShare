package com.sample.sunshare.controller;

import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.WeatherService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/weather")
public class WeatherController {

    @Autowired
    private WeatherService weatherService;

    @GetMapping("/current")
    public ResponseEntity<?> getCurrentWeather(
            @RequestParam(required = false) String location) {
        AuthContextHolder.requireUser();
        return ResponseEntity.ok(weatherService.getWeatherSummary(location));
    }
}
